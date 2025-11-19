import os
import json
import numpy as np
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from flask import send_from_directory, url_for

from db import SessionLocal, init_db, Item, ItemImage
from models.embedder import ImageEmbedder
from indexer import FaissIndex
from utils import save_upload, is_allowed, upload_file_path_to_gcs
from messaging import Messenger
from notification_service import notification_service, MatchNotification

load_dotenv()

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./data/uploads")
INDEX_DIR = os.getenv("INDEX_DIR", "./data/index")
MAX_FILE_SIZE = int(os.getenv("MAX_FILE_SIZE", 5 * 1024 * 1024))  # default 5 MiB
# Optional GCS bucket for uploads
GCS_BUCKET = os.getenv("GCS_BUCKET", "")
# Whether to return signed URLs for GCS uploads (recommended for private buckets)
USE_SIGNED_URLS = os.getenv("USE_SIGNED_URLS", "false").lower() in ("true", "1", "yes")
# Signed URL expiry in seconds (default 1 hour)
SIGNED_URL_EXPIRY = int(os.getenv("SIGNED_URL_EXPIRY", 3600))
# Percentage threshold (0-100). If similarity percent >= this, send notifications.
MATCH_NOTIFY_PERCENT = float(os.getenv("MATCH_NOTIFY_PERCENT", 70.0))
MATCH_NOTIFY_K = int(os.getenv("MATCH_NOTIFY_K", 5))

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": os.getenv("CORS_ORIGINS", "*")}})

# Serve uploaded files
@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)

# Initialize subsystems
init_db()
embedder = ImageEmbedder()
index = FaissIndex(dim=2048, index_dir=INDEX_DIR)
messenger = Messenger()

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/api/items")
def create_item():
    """Create a new item with one or more images.
    Form fields: title (required), description, owner_name, contact
    Files: images[] (one or more)
    """
    title = request.form.get("title")
    if not title:
        return jsonify({"error": "title is required"}), 400

    description = request.form.get("description")
    owner_name = request.form.get("owner_name")
    contact = request.form.get("contact")

    files = request.files.getlist("images")
    if not files:
        return jsonify({"error": "at least one image is required"}), 400
    bad = [f.filename for f in files if not is_allowed(f.filename)]
    if bad:
        return jsonify({"error": f"unsupported file(s): {bad}"}), 400

    # helper: try to determine FileStorage size without consuming the stream
    def _filestorage_size(fs):
        try:
            if hasattr(fs, "content_length") and fs.content_length:
                return int(fs.content_length)
        except Exception:
            pass
        try:
            # preserve position
            pos = fs.stream.tell()
            fs.stream.seek(0, os.SEEK_END)
            size = fs.stream.tell()
            fs.stream.seek(pos)
            return int(size)
        except Exception:
            return None

    # pre-check sizes if possible
    for f in files:
        sz = _filestorage_size(f)
        if sz is not None and sz > MAX_FILE_SIZE:
            return jsonify({"error": f"file too large: {f.filename}"}), 413

    session = SessionLocal()
    try:
        item = Item(title=title, description=description, owner_name=owner_name, contact=contact)
        session.add(item)
        session.flush()  # get item.id

        # Save images and compute embeddings
        vecs = []
        saved_paths = []
        for fs in files:
            path = save_upload(fs, UPLOAD_DIR)
            # If upstream couldn't tell size, enforce on disk size after save
            try:
                disk_size = os.path.getsize(path)
                if disk_size > MAX_FILE_SIZE:
                    # remove file and abort
                    try:
                        os.remove(path)
                    except Exception:
                        pass
                    return jsonify({"error": f"file too large: {fs.filename}"}), 413
            except Exception:
                # ignore size check failure and continue
                pass
            saved_paths.append(path)
            vec = embedder.embed_file(path).numpy()
            vecs.append(vec)

        # Average embedding across images
        mean_vec = np.stack(vecs, axis=0).mean(axis=0)
        # L2 normalize (safety)
        mean_vec = mean_vec / max(np.linalg.norm(mean_vec), 1e-8)

        # Persist images to DB before commit
        for p in saved_paths:
            session.add(ItemImage(item_id=item.id, file_path=p))

        # Commit DB first so item is durable and has final id
        session.commit()

        # After DB commit, add to FAISS. If index add fails, rollback DB to avoid orphan entries.
        try:
            index.add(mean_vec.astype("float32"), [item.id])
        except Exception as e:
            print(f"Failed to add item {item.id} to FAISS index: {e}")
            # Enqueue a retry job instead of deleting DB entry
            try:
                from db import IndexJob as _IndexJob
                job = _IndexJob(item_id=item.id, status="pending", attempts=0, last_error=str(e))
                session.add(job)
                session.commit()
            except Exception as e2:
                print(f"Failed to enqueue index job for item {item.id}: {e2}")
            return jsonify({"id": item.id, "title": item.title, "images": saved_paths, "index_job_queued": True}), 202

        # Now the item is in FAISS; search for candidates (exclude self) and notify
        try:
            candidates = index.search(mean_vec.astype("float32"), k=MATCH_NOTIFY_K)[0]
            for existing_id, dist in candidates:
                if existing_id is None or int(existing_id) == int(item.id):
                    continue
                try:
                    similarity_pct = max(0.0, (1.0 - float(dist) / 2.0) * 100.0)
                except Exception:
                    similarity_pct = 0.0
                if similarity_pct >= MATCH_NOTIFY_PERCENT:
                    s2 = SessionLocal()
                    try:
                        existing_item = s2.get(Item, int(existing_id))
                        if existing_item:
                            notif = MatchNotification(
                                lost_item_id=existing_item.id,
                                found_item_id=item.id,
                                similarity_score=similarity_pct,
                                lost_item_title=existing_item.title,
                                found_item_title=item.title,
                                owner_contact=existing_item.contact,
                                finder_contact=item.contact,
                                match_timestamp=datetime.now()
                            )
                            try:
                                notification_service.notify_match_found(notif)
                            except Exception as e:
                                print(f"Notification error for match {existing_item.id}-{item.id}: {e}")
                    finally:
                        s2.close()
        except Exception as e:
            print(f"Index search error while notifying matches: {e}")

        # If configured, upload saved files to GCS and update DB rows to point to GCS URLs
        image_urls = []
        if GCS_BUCKET:
            try:
                session2 = SessionLocal()
                try:
                    # For each saved local path, upload to GCS and update corresponding ItemImage
                    for p in saved_paths:
                        try:
                            # If USE_SIGNED_URLS is True, request signed URL; otherwise use public URL or gs://
                            gcs_url = upload_file_path_to_gcs(p, GCS_BUCKET, destination_folder="uploads", return_signed_url=USE_SIGNED_URLS, expiration_seconds=SIGNED_URL_EXPIRY)
                        except Exception as e:
                            print(f"Failed to upload {p} to GCS: {e}")
                            gcs_url = None
                        # update DB entry
                        if gcs_url:
                            rows = session2.query(ItemImage).filter(ItemImage.item_id == item.id, ItemImage.file_path == p).all()
                            for r in rows:
                                r.file_path = gcs_url
                            session2.commit()
                            image_urls.append(gcs_url)
                        else:
                            # fallback to local URL
                            image_urls.append(url_for('uploaded_file', filename=os.path.basename(p), _external=False))
                finally:
                    session2.close()
            except Exception as e:
                print(f"Error updating ItemImage records with GCS URLs: {e}")
                # fallback to local URLs
                image_urls = [url_for('uploaded_file', filename=os.path.basename(p), _external=False) for p in saved_paths]
        else:
            image_urls = [url_for('uploaded_file', filename=os.path.basename(p), _external=False) for p in saved_paths]

        return jsonify({"id": item.id, "title": item.title, "images": image_urls})
    except Exception as e:
        session.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        session.close()

@app.post("/api/search")
def search():
    """Search similar items by image. Returns top-k matches."""
    k = int(request.args.get("k", 5))
    fs = request.files.get("image")
    if not fs:
        return jsonify({"error": "image file required"}), 400
    if not is_allowed(fs.filename):
        return jsonify({"error": "unsupported file type"}), 400
    # check incoming search image size
    try:
        # use request content length or file.stream where available
        content_len = getattr(fs, "content_length", None)
    except Exception:
        content_len = None
    if content_len and content_len > MAX_FILE_SIZE:
        return jsonify({"error": "file too large"}), 413
    # Save temp (optional) and embed
    temp_path = save_upload(fs, os.path.join(UPLOAD_DIR, "queries"))
    # ensure temp file is within size limits
    try:
        if os.path.getsize(temp_path) > MAX_FILE_SIZE:
            try:
                os.remove(temp_path)
            except Exception:
                pass
            return jsonify({"error": "file too large"}), 413
    except Exception:
        pass
    q = embedder.embed_file(temp_path).numpy()
    q = q / max(np.linalg.norm(q), 1e-8)

    results = index.search(q.astype("float32"), k=k)[0]  # list[(id, dist)]
    # Join with DB
    session = SessionLocal()
    payload = []
    try:
        for item_id, dist in results:
            item = session.get(Item, item_id)
            if not item:
                continue
            # convert image file paths to URLs (if already an absolute URL, use it)
            images = []
            for im in item.images:
                p = im.file_path or ''
                if p.startswith('http://') or p.startswith('https://'):
                    images.append(p)
                else:
                    images.append(url_for('uploaded_file', filename=os.path.basename(p), _external=False))
            payload.append({
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "owner_name": item.owner_name,
                "contact": item.contact,
                "distance": dist,
                "images": images
            })
    finally:
        session.close()
    return jsonify({"matches": payload})

@app.post("/api/notify")
def notify():
    data = request.get_json(silent=True) or {}
    to = data.get("to")
    message = data.get("message")
    if not to or not message:
        return jsonify({"error": "to and message are required"}), 400
    try:
        res = messenger.send_sms(to=to, body=message)
        return jsonify({"ok": True, "result": res})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@app.get('/api/items')
def list_items():
    """Return all items (simple listing)."""
    session = SessionLocal()
    try:
        items = session.query(Item).order_by(Item.created_at.desc()).all()
        out = []
        for it in items:
            images = []
            for im in it.images:
                p = im.file_path or ''
                if p.startswith('http://') or p.startswith('https://'):
                    images.append(p)
                else:
                    images.append(url_for('uploaded_file', filename=os.path.basename(p), _external=False))
            out.append({
                'id': it.id,
                'title': it.title,
                'description': it.description,
                'owner_name': it.owner_name,
                'contact': it.contact,
                'created_at': it.created_at.isoformat() if it.created_at else None,
                'images': images,
            })
        return jsonify({'items': out})
    finally:
        session.close()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)

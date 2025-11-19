"""Simple worker to process pending IndexJob entries.

Run periodically (cron, supervisor, or as a one-off) to retry adding items to FAISS.
"""
import time
import traceback
from backend.db import SessionLocal, IndexJob, Item, ItemImage
from backend.indexer import FaissIndex
from backend.models.embedder import ImageEmbedder
import os
import json

INDEX_DIR = os.getenv("INDEX_DIR", "./data/index")
DIM = 2048


def process_once(max_attempts=5):
    session = SessionLocal()
    try:
        jobs = session.query(IndexJob).filter(IndexJob.status == "pending").all()
        if not jobs:
            print("No pending index jobs")
            return
        print(f"Found {len(jobs)} pending job(s)")
        index = FaissIndex(dim=DIM, index_dir=INDEX_DIR)
        embedder = ImageEmbedder()
        for job in jobs:
            print(f"Processing job {job.id} for item {job.item_id}")
            try:
                item = session.get(Item, job.item_id)
                if not item:
                    job.status = "failed"
                    job.last_error = "Item not found"
                    session.commit()
                    continue
                # Build embedding from item images
                vecs = []
                for im in item.images:
                    if os.path.exists(im.file_path):
                        v = embedder.embed_file(im.file_path).numpy()
                        vecs.append(v)
                if not vecs:
                    job.status = "failed"
                    job.last_error = "No image files available for embedding"
                    session.commit()
                    continue
                mean_vec = (sum(vecs) / len(vecs))
                mean_vec = mean_vec / max((mean_vec**2).sum()**0.5, 1e-8)
                # Try add
                index.add(mean_vec.astype("float32"), [item.id])
                job.status = "done"
                job.last_error = None
                session.commit()
                print(f"Job {job.id} completed: item {item.id} added to index")
            except Exception as e:
                job.attempts = (job.attempts or 0) + 1
                job.last_error = traceback.format_exc()
                if job.attempts >= max_attempts:
                    job.status = "failed"
                else:
                    job.status = "pending"
                session.commit()
                print(f"Job {job.id} failed attempt {job.attempts}: {e}")
    finally:
        session.close()


if __name__ == "__main__":
    # simple loop - in production you may use a proper queue/worker framework
    while True:
        process_once()
        time.sleep(10)

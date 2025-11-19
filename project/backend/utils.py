import os
import uuid
from werkzeug.utils import secure_filename
from werkzeug.datastructures import FileStorage
from typing import Optional
import datetime

# Optional Google Cloud Storage support
try:
    from google.cloud import storage
except Exception:
    storage = None

# Allowed image extensions
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}

def is_allowed(filename: Optional[str]) -> bool:
    """
    Check if the file extension is allowed.
    
    Args:
        filename: Name of the file
        
    Returns:
        bool: True if extension is allowed
    """
    if not filename:
        return False
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def save_upload(file: FileStorage, upload_dir: str) -> str:
    """
    Save uploaded file to disk with a unique filename.
    
    Args:
        file: Uploaded file object
        upload_dir: Directory to save the file
        
    Returns:
        str: Path to the saved file
    """
    if not file or not file.filename:
        raise ValueError("No file provided")
    
    if not is_allowed(file.filename):
        raise ValueError(f"File type not allowed: {file.filename}")
    
    # Create upload directory if it doesn't exist
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename
    file_ext = file.filename.rsplit('.', 1)[1].lower()
    unique_filename = f"{uuid.uuid4().hex}.{file_ext}"
    file_path = os.path.join(upload_dir, unique_filename)
    
    # Save file
    file.save(file_path)
    
    return file_path

def get_file_size(file_path: str) -> int:
    """
    Get file size in bytes.
    
    Args:
        file_path: Path to the file
        
    Returns:
        int: File size in bytes
    """
    return os.path.getsize(file_path) if os.path.exists(file_path) else 0

def cleanup_temp_files(directory: str, max_age_hours: int = 24):
    """
    Clean up temporary files older than specified hours.
    
    Args:
        directory: Directory to clean
        max_age_hours: Maximum age in hours before deletion
    """
    import time
    
    if not os.path.exists(directory):
        return
    
    current_time = time.time()
    max_age_seconds = max_age_hours * 3600
    
    for filename in os.listdir(directory):
        file_path = os.path.join(directory, filename)
        if os.path.isfile(file_path):
            file_age = current_time - os.path.getmtime(file_path)
            if file_age > max_age_seconds:
                try:
                    os.remove(file_path)
                    print(f"Cleaned up old file: {file_path}")
                except OSError as e:
                    print(f"Error removing file {file_path}: {e}")

def validate_image_file(file_path: str) -> bool:
    """
    Validate that the file is a valid image.
    
    Args:
        file_path: Path to the image file
        
    Returns:
        bool: True if valid image
    """
    try:
        from PIL import Image
        with Image.open(file_path) as img:
            img.verify()
        return True
    except Exception:
        return False

def get_image_dimensions(file_path: str) -> tuple:
    """
    Get image dimensions.
    
    Args:
        file_path: Path to the image file
        
    Returns:
        tuple: (width, height) or (0, 0) if error
    """
    try:
        from PIL import Image
        with Image.open(file_path) as img:
            return img.size
    except Exception:
        return (0, 0)


def save_upload_to_gcs(file: FileStorage, bucket_name: str, destination_folder: str = "") -> str:
    """
    Upload the provided FileStorage object to Google Cloud Storage and return the public URL or object path.

    Requires `google-cloud-storage` and appropriate credentials (service account on Cloud Run or
    GOOGLE_APPLICATION_CREDENTIALS set locally).

    Args:
        file: Werkzeug FileStorage object
        bucket_name: GCS bucket name
        destination_folder: optional folder inside the bucket

    Returns:
        str: public URL (if bucket is public) or GCS path.
    """
    if storage is None:
        raise RuntimeError("google-cloud-storage is not installed. Install with `pip install google-cloud-storage`")

    if not file or not file.filename:
        raise ValueError("No file provided")
    if not is_allowed(file.filename):
        raise ValueError(f"File type not allowed: {file.filename}")

    client = storage.Client()
    bucket = client.bucket(bucket_name)
    # generate unique name
    ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else 'bin'
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    if destination_folder:
        blob_name = f"{destination_folder.rstrip('/')}/{unique_name}"
    else:
        blob_name = unique_name

    blob = bucket.blob(blob_name)
    # Upload from file stream
    file.stream.seek(0)
    blob.upload_from_file(file.stream, content_type=file.mimetype)

    # Optionally make public (only if you want public access) - recommended: use signed URLs
    # blob.make_public()

    # If the caller requested a signed URL (for private buckets), generate and return it
    # otherwise return public URL (may not be accessible if bucket is private) or gs:// path
    return blob.public_url if blob.public_url else f"gs://{bucket_name}/{blob_name}"


def generate_signed_url(bucket_name: str, blob_name: str, expiration_seconds: int = 3600) -> str:
    """
    Generate a V4 signed URL for the given blob. Requires service account credentials capable of signing URL.

    Args:
        bucket_name: GCS bucket name
        blob_name: path/name of the blob inside the bucket
        expiration_seconds: how long the signed URL is valid (seconds)

    Returns:
        str: signed URL
    """
    if storage is None:
        raise RuntimeError("google-cloud-storage is not installed. Install with `pip install google-cloud-storage`")

    client = storage.Client()
    bucket = client.bucket(bucket_name)
    blob = bucket.blob(blob_name)

    # Use V4 signing. This requires credentials that can sign (service account key or workload identity with signer).
    return blob.generate_signed_url(expiration=datetime.timedelta(seconds=expiration_seconds), version="v4")


def upload_file_path_to_gcs(file_path: str, bucket_name: str, destination_folder: str = "", return_signed_url: bool = False, expiration_seconds: int = 3600) -> str:
    """
    Upload a local file at file_path to GCS and return public URL, signed URL (if requested), or gs:// path.

    Args:
        file_path: local path to upload
        bucket_name: GCS bucket name
        destination_folder: optional folder inside the bucket
        return_signed_url: if True, return a signed URL for the uploaded object (requires signing credentials)
        expiration_seconds: signed URL expiry (seconds)
    """
    if storage is None:
        raise RuntimeError("google-cloud-storage is not installed. Install with `pip install google-cloud-storage`")
    if not os.path.exists(file_path):
        raise FileNotFoundError(file_path)

    client = storage.Client()
    bucket = client.bucket(bucket_name)
    ext = file_path.rsplit('.', 1)[1].lower() if '.' in file_path else 'bin'
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    if destination_folder:
        blob_name = f"{destination_folder.rstrip('/')}/{unique_name}"
    else:
        blob_name = unique_name

    blob = bucket.blob(blob_name)
    blob.upload_from_filename(file_path)

    # If caller asked for a signed URL, generate it
    if return_signed_url:
        return generate_signed_url(bucket_name, blob_name, expiration_seconds=expiration_seconds)

    # Otherwise return public URL (if public) or gs:// path
    if blob.public_url:
        return blob.public_url
    return f"gs://{bucket_name}/{blob_name}"
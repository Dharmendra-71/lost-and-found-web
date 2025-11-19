FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install minimal build deps. FAISS and some torch builds may require additional system libs.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
# Ensure google-cloud-storage is available in the container for GCS uploads
RUN pip install --no-cache-dir -r requirements.txt && pip install --no-cache-dir google-cloud-storage

COPY . /app

EXPOSE 5000

CMD ["python", "app.py"]

# Notes:
# - This Dockerfile is intentionally minimal for development. For a production image
#   that uses GPU-accelerated PyTorch/FAISS, start from an official PyTorch CUDA base
#   image (see DOCKER_NOTES.md) and install gpu-enabled packages instead of cpu-only
#   wheels. Installing FAISS on some platforms requires additional apt packages.
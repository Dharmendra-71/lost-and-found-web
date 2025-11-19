Docker notes — FAISS and PyTorch
================================

This project uses FAISS for nearest-neighbor search and PyTorch (torch/torchvision)
for image embeddings (ResNet). Both libraries have multiple packaging options and
can be tricky to install inside a container depending on whether you need GPU
support.

Recommendations
---------------

- Development (CPU-only, simple):
  - Use the included `Dockerfile` which is a minimal Python image and installs
    packages from `requirements.txt`.
  - If your `requirements.txt` includes `faiss-cpu` and `torch` (CPU wheels), the
    `pip install` step should work on most systems.

- GPU (recommended for performance with large models):
  - Start from an official PyTorch CUDA image, for example:

    - `FROM pytorch/pytorch:2.2.0-cuda11.8-cudnn8-runtime` (example — pick matching CUDA for your drivers)

  - Install FAISS GPU package (e.g., `faiss-gpu`) or build from source matching
    your CUDA version.

- FAISS caveats:
  - On many Linux images `faiss-cpu` pip wheel works fine. For GPU builds you
    must match CUDA versions; using the PyTorch CUDA image reduces friction.
  - If you need advanced indexes or IVF/OPQ, ensure the compiled FAISS supports them.

- PyTorch caveats:
  - Use the PyTorch wheel that matches your CUDA runtime. Visit https://pytorch.org/
    for the recommended pip install command (it may use a custom index URL).

Example: GPU-ready Dockerfile snippet

```Dockerfile
FROM pytorch/pytorch:2.2.0-cuda11.8-cudnn8-runtime
WORKDIR /app
COPY requirements.txt ./
# Install faiss-gpu if you want GPU FAISS. This may require additional system deps.
RUN pip install --no-cache-dir -r requirements.txt
COPY . /app
CMD ["python","app.py"]
```

Testing & Troubleshooting
-------------------------

- Build locally and run interactively to debug install issues:

```bash
docker build -t lf-backend:dev .
docker run --rm -it --gpus all -p 5000:5000 lf-backend:dev bash
```

- Inside the container, try importing torch and faiss and check device availability:

```python
import torch
import faiss
print(torch.__version__)
print(torch.cuda.is_available())
```

Worker for index retries
------------------------

This repo includes a simple worker script at `backend/scripts/process_index_jobs.py` which processes pending indexing jobs created when FAISS `index.add` fails during item creation.

Run it manually inside the container or host environment:

```bash
python backend/scripts/process_index_jobs.py
```

For production, run this under a process supervisor or convert it into a proper queue worker (e.g., using RQ, Celery or a cloud task queue).

Notes for production
--------------------
- Pin exact versions in `requirements.txt` to avoid surprises.
- Consider using multi-stage builds and a smaller runtime image once dependencies
  are installed.
- For model serving at scale, separate embedding service (GPU) and FAISS search
  service (CPU or GPU) can improve performance and scalability.

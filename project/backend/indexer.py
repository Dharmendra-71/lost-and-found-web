import os
import json
import numpy as np
import faiss
from typing import Iterable

class FaissIndex:
    def __init__(self, dim: int, index_dir: str = "./data/index"):
        self.dim = dim
        self.index_dir = index_dir
        os.makedirs(index_dir, exist_ok=True)
        self.index_path = os.path.join(index_dir, "index.faiss")
        self.meta_path = os.path.join(index_dir, "meta.json")
        self._load()

    def _load(self):
        if os.path.exists(self.index_path) and os.path.exists(self.meta_path):
            self.index = faiss.read_index(self.index_path)
            with open(self.meta_path, "r") as f:
                self.meta = json.load(f)
        else:
            self.index = faiss.IndexFlatL2(self.dim)
            self.meta = {"ids": []}

    def add(self, vecs: np.ndarray, ids: Iterable[int]):
        if vecs.ndim == 1:
            vecs = vecs.reshape(1, -1)
        assert vecs.shape[1] == self.dim
        self.index.add(vecs.astype("float32"))
        self.meta["ids"].extend(list(map(int, ids)))
        self._save()

    def search(self, q: np.ndarray, k: int = 5):
        if q.ndim == 1:
            q = q.reshape(1, -1)
        D, I = self.index.search(q.astype("float32"), k)
        # Map FAISS local indices to our item IDs
        id_map = self.meta["ids"]
        results = []
        for dist_list, idx_list in zip(D, I):
            mapped = [(id_map[idx], float(dist)) for idx, dist in zip(idx_list, dist_list) if idx >= 0 and idx < len(id_map)]
            results.append(mapped)
        return results

    def _save(self):
        faiss.write_index(self.index, self.index_path)
        with open(self.meta_path, "w") as f:
            json.dump(self.meta, f)


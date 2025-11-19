"""
Bootstrap script to rebuild FAISS index from existing database items.
Run this if you need to recreate the index from scratch.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import numpy as np
from db import SessionLocal, Item, ItemImage
from models.embedder import ImageEmbedder
from indexer import FaissIndex

def bootstrap_index():
    """Rebuild FAISS index from all items in database."""
    print("Initializing embedder...")
    embedder = ImageEmbedder()
    
    print("Initializing FAISS index...")
    index = FaissIndex(dim=2048, index_dir="./data/index")
    
    # Clear existing index
    index.index = index.index.__class__(2048)
    index.meta = {"ids": []}
    
    session = SessionLocal()
    try:
        items = session.query(Item).all()
        print(f"Found {len(items)} items in database")
        
        for i, item in enumerate(items):
            print(f"Processing item {i+1}/{len(items)}: {item.title}")
            
            if not item.images:
                print(f"  Skipping item {item.id} - no images")
                continue
            
            # Compute embeddings for all images of this item
            vecs = []
            for img in item.images:
                if not os.path.exists(img.file_path):
                    print(f"  Warning: Image not found: {img.file_path}")
                    continue
                
                try:
                    vec = embedder.embed_file(img.file_path).numpy()
                    vecs.append(vec)
                except Exception as e:
                    print(f"  Error processing {img.file_path}: {e}")
                    continue
            
            if not vecs:
                print(f"  Skipping item {item.id} - no valid images")
                continue
            
            # Average embeddings and add to index
            mean_vec = np.stack(vecs, axis=0).mean(axis=0)
            mean_vec = mean_vec / max(np.linalg.norm(mean_vec), 1e-8)
            
            index.add(mean_vec.astype("float32"), [item.id])
            print(f"  Added item {item.id} to index")
        
        print(f"Index rebuilt with {len(index.meta['ids'])} items")
        
    except Exception as e:
        print(f"Error during bootstrap: {e}")
    finally:
        session.close()

if __name__ == "__main__":
    bootstrap_index()
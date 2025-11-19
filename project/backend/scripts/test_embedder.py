"""
Test script for the image embedder.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.embedder import ImageEmbedder
import torch

def test_embedder():
    """Test the image embedder with sample images."""
    print("Initializing ImageEmbedder...")
    embedder = ImageEmbedder()
    
    # Test with a sample image (you'll need to provide actual image paths)
    test_images = [
        # Add paths to test images here
        # "./test_images/sample1.jpg",
        # "./test_images/sample2.jpg",
    ]
    
    if not test_images:
        print("No test images provided. Please add image paths to test_images list.")
        return
    
    for img_path in test_images:
        if not os.path.exists(img_path):
            print(f"Image not found: {img_path}")
            continue
            
        try:
            print(f"\nProcessing: {img_path}")
            embedding = embedder.embed_file(img_path)
            print(f"Embedding shape: {embedding.shape}")
            print(f"Embedding norm: {torch.norm(embedding):.4f}")
            print(f"First 5 values: {embedding[:5].tolist()}")
            
        except Exception as e:
            print(f"Error processing {img_path}: {e}")
    
    # Test similarity computation
    if len(test_images) >= 2:
        try:
            emb1 = embedder.embed_file(test_images[0])
            emb2 = embedder.embed_file(test_images[1])
            similarity = embedder.compute_similarity(emb1, emb2)
            print(f"\nSimilarity between images: {similarity:.4f}")
        except Exception as e:
            print(f"Error computing similarity: {e}")

if __name__ == "__main__":
    test_embedder()
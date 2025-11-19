import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import numpy as np
import os

class ImageEmbedder:
    """
    ResNet50-based image embedder for generating visual features.
    Uses pretrained ResNet50 with global average pooling.
    """
    
    def __init__(self, model_name='resnet50', device=None):
        self.device = device or ('cuda' if torch.cuda.is_available() else 'cpu')
        self.model = self._load_model(model_name)
        self.transform = self._get_transform()
        
    def _load_model(self, model_name):
        """Load pretrained ResNet50 and modify for feature extraction."""
        if model_name == 'resnet50':
            model = models.resnet50(pretrained=True)
            # Remove the final classification layer
            model = nn.Sequential(*list(model.children())[:-1])
        else:
            raise ValueError(f"Unsupported model: {model_name}")
            
        model.eval()
        model.to(self.device)
        return model
    
    def _get_transform(self):
        """Get image preprocessing transforms."""
        return transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            )
        ])
    
    def embed_file(self, image_path: str) -> torch.Tensor:
        """
        Generate embedding for an image file.
        
        Args:
            image_path: Path to the image file
            
        Returns:
            torch.Tensor: Normalized embedding vector (2048-dim for ResNet50)
        """
        if not os.path.exists(image_path):
            raise FileNotFoundError(f"Image not found: {image_path}")
            
        try:
            # Load and preprocess image
            image = Image.open(image_path).convert('RGB')
            tensor = self.transform(image).unsqueeze(0).to(self.device)
            
            # Generate embedding
            with torch.no_grad():
                embedding = self.model(tensor)
                # Global average pooling and flatten
                embedding = embedding.view(embedding.size(0), -1)
                # L2 normalize
                embedding = nn.functional.normalize(embedding, p=2, dim=1)
                
            return embedding.cpu().squeeze(0)
            
        except Exception as e:
            raise RuntimeError(f"Failed to process image {image_path}: {str(e)}")
    
    def embed_batch(self, image_paths: list) -> torch.Tensor:
        """
        Generate embeddings for multiple images.
        
        Args:
            image_paths: List of image file paths
            
        Returns:
            torch.Tensor: Batch of normalized embeddings
        """
        embeddings = []
        for path in image_paths:
            embedding = self.embed_file(path)
            embeddings.append(embedding)
        
        return torch.stack(embeddings)
    
    def compute_similarity(self, emb1: torch.Tensor, emb2: torch.Tensor) -> float:
        """
        Compute cosine similarity between two embeddings.
        
        Args:
            emb1, emb2: Normalized embedding tensors
            
        Returns:
            float: Similarity score (0-1, higher is more similar)
        """
        similarity = torch.cosine_similarity(emb1.unsqueeze(0), emb2.unsqueeze(0))
        return float(similarity.item())
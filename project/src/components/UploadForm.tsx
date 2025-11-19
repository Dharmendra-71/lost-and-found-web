import React, { useState } from 'react';
import { Upload, X, Camera, Image } from 'lucide-react';
import { UploadFormData } from '../types';
import LoadingSpinner from './LoadingSpinner';
import CameraCapture from './CameraCapture';

interface UploadFormProps {
  type: 'lost' | 'found';
  onSubmit: (data: UploadFormData) => Promise<void>;
  isLoading?: boolean;
}

const UploadForm: React.FC<UploadFormProps> = ({ type, onSubmit, isLoading = false }) => {
  const [formData, setFormData] = useState<UploadFormData>({
    itemName: '',
    description: '',
    locationFound: '',
    image: null,
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const handleImageChange = (file: File | null) => {
    setFormData(prev => ({ ...prev, image: file }));
    
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const handleCameraCapture = (file: File) => {
    handleImageChange(file);
    setShowCamera(false);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleImageChange(files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.image || !formData.itemName.trim()) {
      alert('Please fill in all required fields and select an image.');
      return;
    }
    await onSubmit(formData);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Item Name */}
        <div>
          <label htmlFor="itemName" className="block text-sm font-medium text-gray-700 mb-2">
            Item Name *
          </label>
          <input
            type="text"
            id="itemName"
            required
            value={formData.itemName}
            onChange={(e) => setFormData(prev => ({ ...prev, itemName: e.target.value }))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="e.g., Blue Backpack, iPhone 13, etc."
          />
        </div>

        {/* Description or Location */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
            {type === 'lost' ? 'Description' : 'Location Found'} *
          </label>
          <textarea
            id="description"
            required
            rows={3}
            value={type === 'lost' ? formData.description : formData.locationFound}
            onChange={(e) => {
              if (type === 'lost') {
                setFormData(prev => ({ ...prev, description: e.target.value }));
              } else {
                setFormData(prev => ({ ...prev, locationFound: e.target.value }));
              }
            }}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder={
              type === 'lost' 
                ? 'Describe the item in detail (color, size, distinctive features)' 
                : 'Where did you find this item? (building, room, area)'
            }
          />
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Image *
          </label>
          
          {/* Upload Options */}
          <div className="flex space-x-2 mb-4">
            <button
              type="button"
              onClick={() => setShowCamera(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Camera className="h-4 w-4" />
              <span>Use Camera</span>
            </button>
            <span className="flex items-center text-gray-500">or</span>
          </div>
          
          {!imagePreview ? (
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Image className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">
                Drop your image here, or click to select
              </p>
              <p className="text-sm text-gray-500">
                PNG, JPG, GIF up to 10MB
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageChange(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          ) : (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-64 object-cover rounded-lg border border-gray-300"
              />
              <button
                type="button"
                onClick={() => handleImageChange(null)}
                className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-8 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2"
          >
            {isLoading ? (
              <LoadingSpinner size="sm" text="" />
            ) : (
              <>
                <Upload className="h-5 w-5" />
                <span>Submit {type === 'lost' ? 'Lost' : 'Found'} Item</span>
              </>
            )}
          </button>
        </div>

        {/* Camera Modal */}
        {showCamera && (
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={() => setShowCamera(false)}
          />
        )}
      </form>
    </div>
  );
};

export default UploadForm;
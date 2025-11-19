import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Gift } from 'lucide-react';
import UploadForm from '../components/UploadForm';
import { UploadFormData } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';

const UploadFoundPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleSubmit = async (data: UploadFormData) => {
    setIsLoading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('title', data.itemName);
      formData.append('description', data.locationFound || '');
      formData.append('owner_name', user?.name || 'Good Samaritan');
      formData.append('contact', user?.email || 'no-contact@example.com');
      if (data.image) {
        formData.append('images', data.image);
      }

      const result = await api.createItem(formData);
      console.log('Item created:', result);
      
      setMessage({
        type: 'success',
        text: `Found item "${result.title}" reported successfully! We'll help find the owner.`,
      });

      setTimeout(() => {
        navigate('/matches');
      }, 2000);
    } catch (error) {
      console.error('Upload error:', error);
      setMessage({
        type: 'error',
        text: `Failed to report found item: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="bg-green-100 rounded-full p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center">
            <Gift className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Report Found Item</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Help reunite someone with their lost item! Upload a photo and details about what you found.
          </p>
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-lg border ${
            message.type === 'success' 
              ? 'bg-green-50 border-green-200 text-green-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <div className="flex items-center">
              {message.type === 'success' ? (
                <CheckCircle className="h-5 w-5 mr-2" />
              ) : (
                <AlertCircle className="h-5 w-5 mr-2" />
              )}
              <span>{message.text}</span>
            </div>
          </div>
        )}

        {/* Upload Form */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <UploadForm 
            type="found" 
            onSubmit={handleSubmit} 
            isLoading={isLoading}
          />
        </div>

        {/* Guidelines */}
        <div className="mt-8 bg-green-50 rounded-lg p-6 border border-green-200">
          <h3 className="text-lg font-semibold text-green-900 mb-3">Good Samaritan Guidelines</h3>
          <ul className="text-green-800 space-y-2">
            <li>• Take clear photos showing the item's condition and any identifying features</li>
            <li>• Be as specific as possible about where and when you found it</li>
            <li>• Keep the item safe until the owner is found</li>
            <li>• Report valuable items to campus security as well</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default UploadFoundPage;
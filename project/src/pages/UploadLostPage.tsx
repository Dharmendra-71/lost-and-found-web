import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle } from 'lucide-react';
import UploadForm from '../components/UploadForm';
import { UploadFormData } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';

const UploadLostPage: React.FC = () => {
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
      formData.append('description', data.description || '');
      formData.append('owner_name', user?.name || 'Anonymous User');
      formData.append('contact', user?.email || 'no-contact@example.com');
      if (data.image) {
        formData.append('images', data.image);
      }

      const result = await api.createItem(formData);
      console.log('Item created:', result);
      
      setMessage({
        type: 'success',
        text: `Lost item "${result.title}" reported successfully! We'll notify you if any matches are found.`,
      });

      setTimeout(() => {
        navigate('/matches');
      }, 2000);
    } catch (error) {
      console.error('Upload error:', error);
      setMessage({
        type: 'error',
        text: `Failed to report lost item: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
          <div className="bg-red-100 rounded-full p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Report Lost Item</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Provide detailed information about your lost item. The more specific you are, 
            the better our AI can match it with found items.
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
            type="lost" 
            onSubmit={handleSubmit} 
            isLoading={isLoading}
          />
        </div>

        {/* Tips */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6 border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">Tips for Better Matches</h3>
          <ul className="text-blue-800 space-y-2">
            <li>• Include clear, well-lit photos from multiple angles</li>
            <li>• Mention distinctive features, colors, and brands</li>
            <li>• Specify the approximate location and time when lost</li>
            <li>• Include any unique markings, scratches, or accessories</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default UploadLostPage;
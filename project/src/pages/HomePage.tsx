import React from 'react';
import { Link } from 'react-router-dom';
import { Search, Upload, Eye, Zap, Shield, Clock } from 'lucide-react';

const HomePage: React.FC = () => {
  const features = [
    {
      icon: <Zap className="h-8 w-8 text-blue-600" />,
      title: 'AI-Powered Matching',
      description: 'Advanced image recognition technology finds potential matches automatically',
    },
    {
      icon: <Shield className="h-8 w-8 text-green-600" />,
      title: 'Secure & Private',
      description: 'Your data is protected with enterprise-grade security measures',
    },
    {
      icon: <Clock className="h-8 w-8 text-orange-600" />,
      title: 'Real-time Updates',
      description: 'Get notified instantly when potential matches are found',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <div className="flex justify-center mb-8">
            <div className="bg-blue-100 rounded-full p-4">
              <Search className="h-16 w-16 text-blue-600" />
            </div>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Lost & Found
            <span className="block text-blue-600">Image Matcher</span>
          </h1>
          
          <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto">
            Reunite with your lost items using the power of AI. Upload images of lost or found items 
            and let our intelligent matching system help connect them with their owners.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Link
              to="/report-lost"
              className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-lg text-lg font-medium transition-all transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg"
            >
              <Upload className="h-6 w-6" />
              <span>Report Lost Item</span>
            </Link>
            
            <Link
              to="/report-found"
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-lg text-lg font-medium transition-all transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg"
            >
              <Upload className="h-6 w-6" />
              <span>Report Found Item</span>
            </Link>
            
            <Link
              to="/matches"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg text-lg font-medium transition-all transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg"
            >
              <Eye className="h-6 w-6" />
              <span>View Matches</span>
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-6 shadow-md border border-gray-100 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 text-center">
                {feature.title}
              </h3>
              <p className="text-gray-600 text-center">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* Stats Section */}
        <div className="mt-20 bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-blue-600 mb-2">1,247</div>
              <div className="text-gray-600">Items Reported</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600 mb-2">892</div>
              <div className="text-gray-600">Successful Matches</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-orange-600 mb-2">95%</div>
              <div className="text-gray-600">Match Accuracy</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600 mb-2">24/7</div>
              <div className="text-gray-600">AI Monitoring</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
import React, { useState, useEffect } from 'react';
import { Search, Filter, Eye, Camera, Upload } from 'lucide-react';
import { Match } from '../types';
import MatchCard from '../components/MatchCard';
import LoadingSpinner from '../components/LoadingSpinner';
import CameraCapture from '../components/CameraCapture';
import { api } from '../utils/api';

const MatchesPage: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Mock data for demonstration
  const mockMatches: Match[] = [
    {
      id: '1',
      lostItem: {
        id: 'lost1',
        itemName: 'Blue Backpack',
        description: 'Navy blue Jansport backpack with laptop compartment',
        imageUrl: 'https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateReported: '2025-01-15',
        status: 'active',
      },
      foundItem: {
        id: 'found1',
        itemName: 'Blue Backpack',
        locationFound: 'Library Study Room 203',
        imageUrl: 'https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateFound: '2025-01-16',
        status: 'active',
      },
      similarity: 92,
      status: 'pending',
      dateMatched: '2025-01-16T10:30:00Z',
    },
    {
      id: '2',
      lostItem: {
        id: 'lost2',
        itemName: 'iPhone 13',
        description: 'Black iPhone 13 with cracked screen protector',
        imageUrl: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateReported: '2025-01-14',
        status: 'active',
      },
      foundItem: {
        id: 'found2',
        itemName: 'Black Phone',
        locationFound: 'Cafeteria Table 12',
        imageUrl: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateFound: '2025-01-15',
        status: 'active',
      },
      similarity: 87,
      status: 'verified',
      dateMatched: '2025-01-15T14:22:00Z',
    },
    {
      id: '3',
      lostItem: {
        id: 'lost3',
        itemName: 'Red Water Bottle',
        description: 'Stainless steel red water bottle with dents',
        imageUrl: 'https://images.pexels.com/photos/1000084/pexels-photo-1000084.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateReported: '2025-01-13',
        status: 'active',
      },
      foundItem: {
        id: 'found3',
        itemName: 'Water Bottle',
        locationFound: 'Gymnasium Floor',
        imageUrl: 'https://images.pexels.com/photos/1000084/pexels-photo-1000084.jpeg?auto=compress&cs=tinysrgb&w=400',
        dateFound: '2025-01-14',
        status: 'active',
      },
      similarity: 76,
      status: 'pending',
      dateMatched: '2025-01-14T09:15:00Z',
    },
  ];

  useEffect(() => {
    const fetchMatches = async () => {
      setIsLoading(true);
      try {
        // Try to fetch real items from backend and transform into simple match-like entries
        const data = await api.getItems();
        const items = data.items || [];
        const mapped = items.map((it: any, idx: number) => ({
          id: String(it.id || idx),
          lostItem: {
            id: `lost-${it.id}`,
            itemName: it.title,
            description: it.description || '',
            imageUrl: it.images?.[0] || '',
            dateReported: it.created_at || '',
            status: 'active',
          },
          foundItem: {
            id: `found-${it.id}`,
            itemName: it.title,
            locationFound: it.description || '',
            imageUrl: it.images?.[0] || '',
            dateFound: it.created_at || '',
            status: 'active',
          },
          similarity: 100,
          status: 'pending',
          dateMatched: it.created_at || new Date().toISOString(),
        }));
        setMatches(mapped);
      } catch (error) {
        console.error('Failed to fetch matches/items:', error);
        // fallback to mock data
        setMatches(mockMatches);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatches();
  }, []);

  const filteredMatches = matches.filter(match => {
    const matchesFilter = filter === 'all' || match.status === filter;
    const matchesSearch = match.lostItem.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         match.foundItem.itemName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getFilterCount = (status: typeof filter) => {
    if (status === 'all') return matches.length;
    return matches.filter(match => match.status === status).length;
  };

  const handleImageSearch = async (file: File) => {
    setIsSearching(true);
    try {
      const results = await api.searchSimilar(file, 10);
      console.log('Search results:', results);
      // You could show search results in a modal or update the matches
      alert(`Found ${results.matches?.length || 0} similar items!`);
    } catch (error) {
      console.error('Search failed:', error);
      alert('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCameraCapture = (file: File) => {
    handleImageSearch(file);
    setShowCamera(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageSearch(file);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="bg-blue-100 rounded-full p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center">
            <Eye className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Potential Matches</h1>
          <p className="text-lg text-gray-600">
            AI-powered matching results for lost and found items
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            {/* Image Search */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowCamera(true)}
                disabled={isSearching}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                <Camera className="h-4 w-4" />
                <span>Search by Camera</span>
              </button>
              
              <label className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>Search by Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={isSearching}
                />
              </label>
            </div>

            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Filters */}
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <div className="flex space-x-1">
                {(['all', 'pending', 'verified', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      filter === status
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)} ({getFilterCount(status)})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <LoadingSpinner text="Loading matches..." />
        ) : filteredMatches.length === 0 ? (
          <div className="text-center py-12">
            <Eye className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No matches found</h3>
            <p className="text-gray-600">
              {searchTerm || filter !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'Check back later as new items are processed by our AI system.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredMatches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}

        {/* Camera Modal */}
        {showCamera && (
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={() => setShowCamera(false)}
          />
        )}

        {/* Search Loading */}
        {isSearching && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
            <div className="bg-white rounded-lg p-6">
              <LoadingSpinner text="Searching for similar items..." />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchesPage;
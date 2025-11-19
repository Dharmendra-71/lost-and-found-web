import React, { useState, useEffect } from 'react';
import { Settings, Users, TrendingUp, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { Match, LostItem, FoundItem } from '../types';
import MatchCard from '../components/MatchCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { api } from '../utils/api';

const AdminDashboard: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'items'>('overview');

  // Mock data for demonstration
  const mockMatches: Match[] = [
    {
      id: '1',
      lostItem: {
        id: 'lost1',
        itemName: 'Blue Backpack',
        description: 'Navy blue Jansport backpack',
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
  ];

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Simulate API calls
        await new Promise(resolve => setTimeout(resolve, 1000));
        setMatches(mockMatches);
        setLostItems([]);
        setFoundItems([]);
      } catch (error) {
        console.error('Failed to fetch admin data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleVerifyMatch = async (matchId: string, action: 'verify' | 'reject') => {
    try {
      // await api.verifyMatch(matchId, action);
      
      setMatches(prev => 
        prev.map(match => 
          match.id === matchId 
            ? { ...match, status: action === 'verify' ? 'verified' : 'rejected' }
            : match
        )
      );
      
      console.log(`Match ${matchId} ${action}ed`);
    } catch (error) {
      console.error(`Failed to ${action} match:`, error);
    }
  };

  const stats = {
    totalItems: lostItems.length + foundItems.length,
    pendingMatches: matches.filter(m => m.status === 'pending').length,
    verifiedMatches: matches.filter(m => m.status === 'verified').length,
    successRate: Math.round((matches.filter(m => m.status === 'verified').length / Math.max(matches.length, 1)) * 100),
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
          <div className="flex items-center">
            <Users className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">{stats.totalItems}</h3>
              <p className="text-gray-600">Total Items</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
          <div className="flex items-center">
            <Clock className="h-8 w-8 text-yellow-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">{stats.pendingMatches}</h3>
              <p className="text-gray-600">Pending Matches</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">{stats.verifiedMatches}</h3>
              <p className="text-gray-600">Verified Matches</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-purple-600" />
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">{stats.successRate}%</h3>
              <p className="text-gray-600">Success Rate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-4">
          <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-gray-700">New match found for Blue Backpack with 92% similarity</span>
            <span className="text-xs text-gray-500 ml-auto">2 hours ago</span>
          </div>
          <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
            <Users className="h-5 w-5 text-green-600" />
            <span className="text-sm text-gray-700">Match verified: iPhone 13 successfully reunited</span>
            <span className="text-xs text-gray-500 ml-auto">5 hours ago</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMatches = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Pending Matches</h3>
        <div className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-yellow-500" />
          <span className="text-sm text-gray-600">{stats.pendingMatches} require review</span>
        </div>
      </div>
      
      {matches.filter(m => m.status === 'pending').length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-md">
          <CheckCircle className="h-16 w-16 text-green-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-600">No pending matches to review at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {matches.filter(m => m.status === 'pending').map((match) => (
            <MatchCard 
              key={match.id} 
              match={match} 
              onVerify={handleVerifyMatch}
              showActions={true}
            />
          ))}
        </div>
      )}
    </div>
  );

  const renderItems = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Lost Items ({lostItems.length})</h3>
          <p className="text-gray-600">Recent lost item reports will appear here.</p>
        </div>
        
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Found Items ({foundItems.length})</h3>
          <p className="text-gray-600">Recent found item reports will appear here.</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center">
            <Settings className="h-8 w-8 text-purple-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Admin Dashboard</h1>
          <p className="text-lg text-gray-600">
            Manage lost and found items, verify matches, and monitor system performance
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'overview', label: 'Overview', icon: TrendingUp },
                { id: 'matches', label: 'Matches', icon: CheckCircle },
                { id: 'items', label: 'Items', icon: Users },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id as typeof activeTab)}
                  className={`flex items-center space-x-2 py-4 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <LoadingSpinner text="Loading dashboard..." />
        ) : (
          <div>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'matches' && renderMatches()}
            {activeTab === 'items' && renderItems()}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
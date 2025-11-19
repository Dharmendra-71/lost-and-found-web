import React from 'react';
import { CheckCircle, XCircle, Clock, MapPin, Calendar } from 'lucide-react';
import { Match } from '../types';

interface MatchCardProps {
  match: Match;
  onVerify?: (matchId: string, action: 'verify' | 'reject') => void;
  showActions?: boolean;
}

const MatchCard: React.FC<MatchCardProps> = ({ match, onVerify, showActions = false }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'rejected':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-yellow-600 bg-yellow-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getSimilarityColor = (similarity: number) => {
    if (similarity >= 80) return 'text-green-600 bg-green-100';
    if (similarity >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-2">
            <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(match.status)}`}>
              {getStatusIcon(match.status)}
              <span className="capitalize">{match.status}</span>
            </span>
          </div>
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold ${getSimilarityColor(match.similarity)}`}>
            {match.similarity}% Match
          </span>
        </div>

        {/* Images */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Lost Item</h4>
            <img
              src={match.lostItem.imageUrl}
              alt={match.lostItem.itemName}
              className="w-full h-32 object-cover rounded-lg border border-gray-200"
            />
            <p className="text-sm font-medium text-gray-900 mt-2">{match.lostItem.itemName}</p>
            <p className="text-xs text-gray-600 truncate">{match.lostItem.description}</p>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Found Item</h4>
            <img
              src={match.foundItem.imageUrl}
              alt={match.foundItem.itemName}
              className="w-full h-32 object-cover rounded-lg border border-gray-200"
            />
            <p className="text-sm font-medium text-gray-900 mt-2">{match.foundItem.itemName}</p>
            <div className="flex items-center space-x-1 mt-1">
              <MapPin className="h-3 w-3 text-gray-400" />
              <p className="text-xs text-gray-600 truncate">{match.foundItem.locationFound}</p>
            </div>
          </div>
        </div>

        {/* Dates */}
        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <div className="flex items-center space-x-1">
            <Calendar className="h-3 w-3" />
            <span>Matched: {new Date(match.dateMatched).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Actions */}
        {showActions && match.status === 'pending' && onVerify && (
          <div className="flex space-x-3">
            <button
              onClick={() => onVerify(match.id, 'verify')}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center space-x-1"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Verify Match</span>
            </button>
            <button
              onClick={() => onVerify(match.id, 'reject')}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center space-x-1"
            >
              <XCircle className="h-4 w-4" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MatchCard;
export interface LostItem {
  id: string;
  itemName: string;
  description: string;
  imageUrl: string;
  dateReported: string;
  status: 'active' | 'found' | 'closed';
}

export interface FoundItem {
  id: string;
  itemName: string;
  locationFound: string;
  imageUrl: string;
  dateFound: string;
  status: 'active' | 'claimed' | 'closed';
}

export interface Match {
  id: string;
  lostItem: LostItem;
  foundItem: FoundItem;
  similarity: number;
  status: 'pending' | 'verified' | 'rejected';
  dateMatched: string;
}

export interface UploadFormData {
  itemName: string;
  description?: string;
  locationFound?: string;
  image: File | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  loginTime: string;
}

export interface LoginFormData {
  name: string;
  email: string;
}
// Mock API service for development when backend is not available
export interface MockItem {
  id: number;
  title: string;
  description?: string;
  owner_name: string;
  contact: string;
  images: string[];
  created_at: string;
}

export interface MockSearchResult {
  id: number;
  title: string;
  description?: string;
  owner_name: string;
  contact: string;
  distance: number;
  images: string[];
}

// In-memory storage for mock data
let mockItems: MockItem[] = [
  {
    id: 1,
    title: "Blue Backpack",
    description: "Lost near the library, has a small tear on the front pocket",
    owner_name: "John Doe",
    contact: "john@example.com",
    images: ["https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg"],
    created_at: new Date().toISOString()
  },
  {
    id: 2,
    title: "Silver iPhone",
    description: "iPhone 12 with a clear case",
    owner_name: "Jane Smith",
    contact: "jane@example.com",
    images: ["https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg"],
    created_at: new Date().toISOString()
  }
];

let nextId = 3;

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const mockApi = {
  createItem: async (formData: FormData): Promise<{ id: number; title: string; images: string[] }> => {
    await delay(1000); // Simulate network delay
    
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const owner_name = formData.get('owner_name') as string;
    const contact = formData.get('contact') as string;
    
    if (!title) {
      throw new Error('Title is required');
    }
    
    // Create mock image URLs for uploaded files
    const images = ['https://images.pexels.com/photos/1029604/pexels-photo-1029604.jpeg'];
    
    const newItem: MockItem = {
      id: nextId++,
      title,
      description,
      owner_name,
      contact,
      images,
      created_at: new Date().toISOString()
    };
    
    mockItems.push(newItem);
    
    return {
      id: newItem.id,
      title: newItem.title,
      images: newItem.images
    };
  },

  searchSimilar: async (imageFile: File, k: number = 5): Promise<{ matches: MockSearchResult[] }> => {
    await delay(800); // Simulate network delay
    
    // Return mock search results with random similarity scores
    const matches: MockSearchResult[] = mockItems.slice(0, k).map(item => ({
      ...item,
      distance: Math.random() * 0.5 // Random similarity score between 0-0.5
    }));
    
    return { matches };
  },

  sendNotification: async (to: string, message: string): Promise<{ ok: boolean; result?: any }> => {
    await delay(500);
    
    console.log(`Mock SMS sent to ${to}: ${message}`);
    
    return {
      ok: true,
      result: { sid: 'mock_message_id_' + Date.now() }
    };
  },

  healthCheck: async (): Promise<{ status: string }> => {
    await delay(200);
    return { status: 'ok' };
  }
};
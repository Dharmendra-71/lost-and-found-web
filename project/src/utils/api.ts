import { mockApi } from './mockApi';

// Check if we're in development and backend is not available
const USE_MOCK_API = import.meta.env.DEV;

const API_BASE_URL = '/api'; // Proxied to Flask backend

// Helper function to try real API first, fallback to mock
async function tryApiWithFallback<T>(
  realApiCall: () => Promise<T>,
  mockApiCall: () => Promise<T>
): Promise<T> {
  if (USE_MOCK_API) {
    try {
      // Try real API first
      return await realApiCall();
    } catch (error) {
      console.warn('Backend not available, using mock API:', error);
      // Fallback to mock API
      return await mockApiCall();
    }
  }
  return await realApiCall();
}

export const api = {
  createItem: async (formData: FormData) => {
    return tryApiWithFallback(
      async () => {
        const response = await fetch(`${API_BASE_URL}/items`, {
          method: 'POST',
          body: formData,
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      },
      () => mockApi.createItem(formData)
    );
  },

  searchSimilar: async (imageFile: File, k: number = 5) => {
    return tryApiWithFallback(
      async () => {
        const formData = new FormData();
        formData.append('image', imageFile);
        
        const response = await fetch(`${API_BASE_URL}/search?k=${k}`, {
          method: 'POST',
          body: formData,
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      },
      () => mockApi.searchSimilar(imageFile, k)
    );
  },

  sendNotification: async (to: string, message: string) => {
    return tryApiWithFallback(
      async () => {
        const response = await fetch(`${API_BASE_URL}/notify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ to, message }),
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      },
      () => mockApi.sendNotification(to, message)
    );
  },

  healthCheck: async () => {
    return tryApiWithFallback(
      async () => {
        const response = await fetch(`/health`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      },
      () => mockApi.healthCheck()
    );
  },
  getItems: async () => {
    return tryApiWithFallback(
      async () => {
        const response = await fetch(`${API_BASE_URL}/items`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return response.json();
      },
      () => mockApi.getItems()
    );
  },
};
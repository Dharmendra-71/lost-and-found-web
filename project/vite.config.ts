import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy API requests to the backend in dev to avoid CORS and allow relative /api calls.
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        // keep /api prefix so backend routes remain the same
      },
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});

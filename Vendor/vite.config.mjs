import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { handleUploadStorage } from './server/uploadStorageProxy.mjs';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'vendor-upload-storage-proxy',
      configureServer(server) {
        server.middlewares.use('/api/upload-storage', handleUploadStorage);
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
    proxy: {
      '/api/v1': {
        target: process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
      '/rental-vehicle-assets': {
        target: 'http://127.0.0.1:9000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4175,
    strictPort: true,
  },
});

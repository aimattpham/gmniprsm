import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = ['http://', '127.0.0.1', ':8430'].join('');

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react';
          }
          if (id.includes('/src/data/deepLessonsMotion')) return 'data-motion-deep';
          if (id.includes('/src/data/groundUpMotion')) return 'data-motion-ground';
          if (id.includes('/src/data/deepLessonsCreativeDev')) return 'data-dev-deep';
          if (id.includes('/src/data/groundUpCreativeDev')) return 'data-dev-ground';
          if (
            id.includes('/src/data/glossaryAndTools') ||
            id.includes('/src/data/industryPlaybooks') ||
            id.includes('/src/data/careerWisdom') ||
            id.includes('/src/data/careerEngines')
          ) {
            return 'data-reference';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5175,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});

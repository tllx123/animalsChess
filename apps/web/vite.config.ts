import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_PORT = process.env.PORT ?? '3011';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // 按第三方生态与共享数据包拆分产物，提升缓存命中并避免单文件过大
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/node_modules/')) {
            if (
              normalized.includes('/react-dom/') ||
              normalized.includes('/react/') ||
              normalized.includes('/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (
              normalized.includes('/socket.io-client/') ||
              normalized.includes('/engine.io-client/')
            ) {
              return 'vendor-socket';
            }
            if (normalized.includes('/lucide-react/')) {
              return 'vendor-icons';
            }
            return 'vendor';
          }
          if (normalized.includes('/packages/shared/')) {
            return 'shared-data';
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5175,
    proxy: {
      '/api': {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
        xfwd: true,
      },
      '/socket.io': {
        target: `http://localhost:${API_PORT}`,
        ws: true,
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
});

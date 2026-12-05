import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base './' guarantees smooth deployment on GitHub Pages under any repository name
// as well as local/on-premise servers without broken asset paths.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor_react: ['react', 'react-dom'],
          vendor_charts: ['recharts'],
          vendor_xlsx: ['xlsx'],
          vendor_icons: ['lucide-react'],
        },
      },
    },
  },
});

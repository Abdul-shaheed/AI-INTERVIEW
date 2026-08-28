import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    cssCodeSplit: true,
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Chunk Three.js separately
          if (id.includes('node_modules/three') || id.includes('node_modules/@types/three')) {
            return 'three';
          }
          // Chunk fiber/drei separately
          if (id.includes('node_modules/@react-three') || id.includes('node_modules/scheduler')) {
            return 'react-three';
          }
          // Chunk motion / gsap separately
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/gsap')) {
            return 'animations';
          }
          // Chunk lucide-react separately to avoid icon bloat in vendor
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          // Chunk other node modules
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        }
      }
    },
    chunkSizeWarningLimit: 1500,
  },
  esbuild: {
    // Drop logs and debugger in production builds for faster speed and clean code
    drop: ['console', 'debugger'],
  }
});

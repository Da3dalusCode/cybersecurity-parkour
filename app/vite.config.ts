import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/cybersecurity-parkour/',
  // Keep the stable 3D runtime cacheable across game and room updates.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/three.core.js')) return 'three-core'
          if (id.includes('/node_modules/three/build/three.module.js')) return 'three-webgl'
        },
      },
    },
  },
});

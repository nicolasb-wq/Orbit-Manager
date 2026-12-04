import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves this repository below /Orbit-Manager/.
  base: '/Orbit-Manager/',
  build: {
    rollupOptions: {
      input: {
        legacy: 'index.html',
        orbitManager2: 'orbit-manager-2.html'
      }
    }
  },
  test: undefined
});
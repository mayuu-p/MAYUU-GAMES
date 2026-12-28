import { defineConfig } from 'vite';

export default defineConfig({
  base: '/MAYUU-GAMES/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: 'index.html',
        controller: 'controller.html',
        racing: 'racing.html',
        openWorld: 'open-world.html',
        lastStand: 'last-stand.html'
      }
    }
  }
});

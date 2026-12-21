import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages project sites are served from /<repo>/. Set BASE_PATH=/ for a
// custom domain or user site. Local development always uses /; `vite preview`
// also needs BASE_PATH=/FoundyDesk/ to serve the production build under the
// same prefix it was built with.
export default defineConfig(({ command }) => ({
  base: process.env.BASE_PATH ?? (command === 'build' ? '/FoundyDesk/' : '/'),
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
}));

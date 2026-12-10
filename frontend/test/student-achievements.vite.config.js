import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envFile: false,
  base: './',
  build: {
    outDir: '../.taste-skill/student-achievements-preview',
    emptyOutDir: false,
    rollupOptions: { input: 'test/student-achievements-review.html' },
  },
});

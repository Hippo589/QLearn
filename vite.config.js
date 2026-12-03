import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    license: true,
    rolldownOptions: { input: ['index.html', 'milk-preview.html'] },
  },
});

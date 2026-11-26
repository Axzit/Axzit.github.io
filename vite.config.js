import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base: './',
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: [page('./index.html'), page('./sandsim/index.html')],
    },
  },
});

import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Content scripts cannot be ES modules, so the content script is built on its own as one file.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/content/index.ts'),
      formats: ['iife'],
      name: 'babelbeeContent',
      fileName: () => 'content.js',
    },
  },
});

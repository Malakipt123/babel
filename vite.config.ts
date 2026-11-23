import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;
const ICON_SIZES = [16, 32, 48, 128];

// Writes dist/manifest.json with the version from package.json (bump it with `npm version`)
// and copies the icons from brand/ (single source of truth) into dist/icons.
function extensionFiles(): Plugin {
  return {
    name: 'babelbee-extension-files',
    generateBundle() {
      const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
      const manifest = JSON.parse(readFileSync(resolve(root, 'src/manifest.json'), 'utf8'));
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: JSON.stringify({ ...manifest, version }, null, 2),
      });
      for (const size of ICON_SIZES) {
        this.emitFile({
          type: 'asset',
          fileName: `icons/icon-${size}.png`,
          source: readFileSync(resolve(root, `brand/icon-${size}.png`)),
        });
      }
    },
  };
}

export default defineConfig({
  root: 'src',
  base: './',
  publicDir: false,
  plugins: [extensionFiles()],
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve(root, 'src/sidepanel/index.html'),
        options: resolve(root, 'src/options/index.html'),
        background: resolve(root, 'src/background/index.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  test: {
    root,
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts', 'src/content/conversation.ts'],
      // Browser-only glue (chrome.* storage and the built-in AI) is covered by the manual checks.
      exclude: [
        'src/lib/storage.ts',
        'src/lib/ai/builtin.ts',
        'src/lib/ai/index.ts',
        'src/lib/types.ts',
      ],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});

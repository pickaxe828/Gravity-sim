import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const fromRoot = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  root: fromRoot('./src'),
  // Relative asset URLs so the build works under any sub-path (e.g. GitHub Pages /Gravity-sim/).
  base: './',
  build: {
    // root is src/, so put the build back at the repo-level dist/ that the Pages workflow uploads
    outDir: fromRoot('./dist'),
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '~bootstrap': fromRoot('./node_modules/bootstrap'),
    },
  },
  server: {
    port: 8080,
  },
})

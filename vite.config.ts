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
  css: {
    preprocessorOptions: {
      scss: {
        // Bootstrap 5.3's own Sass still uses @import and global colour functions;
        // hide deprecation warnings from dependencies so only our own stylesheet's show.
        quietDeps: true,
      },
    },
  },
  server: {
    port: 8080,
  },
})

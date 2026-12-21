import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function injectSwPrecache(): Plugin {
  return {
    name: 'inject-sw-precache',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const urls = new Set<string>(['./', './index.html', './manifest.webmanifest', './icons/icon.svg']);
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else {
            const rel = path.relative(distDir, full).replaceAll(path.sep, '/');
            if (rel !== 'sw.js' && !rel.endsWith('.map')) {
              urls.add(`./${rel}`);
            }
          }
        }
      };
      walk(distDir);

      const content = fs.readFileSync(swPath, 'utf8');
      const version = Date.now().toString(36);
      const updated = content
        .replace("'__PRECACHE_VERSION__'", JSON.stringify(`medquest-${version}`))
        .replace("['__PRECACHE_URLS__']", JSON.stringify(Array.from(urls), null, 2));
      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), injectSwPrecache()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});

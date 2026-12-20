import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The API runs on 3000.
  server: { port: 3001 },
  // Resolves the `@/` alias from tsconfig.json's `paths`.
  resolve: { tsconfigPaths: true },
  // Start's plugin must run before React's. Nitro, last, builds a Node server for the VPS.
  plugins: [
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    nitro({
      // Dev only: sign-in goes to the API, as Caddy does live (ADR 0014). Vite's own
      // server.proxy never runs, because Nitro answers every page request before it.
      devProxy: { '/api/auth/**': 'http://localhost:3000' },
    }),
  ],
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The admin dev server already uses 5173.
  server: { port: 5174 },
  test: {
    include: ['src/**/*.spec.ts'],
  },
});

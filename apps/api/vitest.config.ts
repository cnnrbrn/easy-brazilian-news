import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // esbuild drops decorator metadata, which Nest's DI needs.
  plugins: [swc.vite()],
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    globalSetup: ['src/test/global-setup.ts'],
    // Specs share one test database.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      // Wiring, not logic: modules that only register providers, the schema
      // definition, and the entrypoint. Counting them makes the number say
      // less, not more.
      exclude: [
        'src/**/*.spec.ts',
        'src/**/*.module.ts',
        'src/db/schema.ts',
        'src/main.ts',
        'src/test/**',
      ],
    },
  },
});

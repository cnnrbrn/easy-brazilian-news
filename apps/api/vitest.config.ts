import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      // Wiring, not logic: modules that only register providers, the schema
      // definition, and the entrypoint. Counting them makes the number say
      // less, not more.
      exclude: ["src/**/*.spec.ts", "src/**/*.module.ts", "src/db/schema.ts", "src/main.ts"],
    },
  },
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // These need the Workers runtime: npm run test:restart (vitest.workers.config.ts).
    exclude: ["**/node_modules/**", "test/restart/**"],
    // PGlite (Postgres in WASM) takes 2 to 6 seconds to start on a laptop, more than vitest's 5 s default.
    // This only allows more time; no assertion changes.
    testTimeout: 30_000,
    // Since step 32 every PGlite database also loads pgvector, and on the founder's laptop a beforeEach that
    // builds one took over vitest's 10 s hook default (16 Dec 2026). Same reasoning: more time, no assertion changes.
    hookTimeout: 60_000,
  },
});

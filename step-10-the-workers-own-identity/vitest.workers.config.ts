// Step 9: tests that need the real Workers runtime (npm run test:restart). Everything else runs in vitest.config.ts.
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { Response } from "miniflare";
import { defineConfig } from "vitest/config";
import { pgHost } from "./test/restart/pg-host.ts";

export default defineConfig({
  plugins: [
    cloudflareTest({
      main: "./test/restart/day-worker.ts",
      miniflare: {
        compatibilityDate: "2026-12-20",
        compatibilityFlags: ["nodejs_compat"],
        durableObjects: { DAY: { className: "DayWorker", useSQLite: true } },
        serviceBindings: { PG: async (req: { text(): Promise<string> }) => { const r = await pgHost(req); return new Response(r.body, { status: r.status }); } },
      } as never,
    }),
  ],
  test: { include: ["test/restart/*.workers.test.ts"], testTimeout: 300_000 },
});

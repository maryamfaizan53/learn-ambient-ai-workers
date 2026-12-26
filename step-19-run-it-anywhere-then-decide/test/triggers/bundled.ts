// The deployed Worker is one file that esbuild joins, and joining can break what works file by file: on 26 December 2026
// the first live trial stopped at every model call, because the joined file used a class of Pi's before it was made.
// This joins the Worker's own entry as Wrangler does and hands back its handlers. Only the database is replaced.
import { mkdtempSync, writeFileSync } from "node:fs";
import { builtinModules, createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { TenantDb } from "../../src/db/types.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
type Handlers = {
  queue(batch: { queue: string; messages: unknown[] }, env: unknown, ctx: unknown): Promise<void>;
  scheduled(c: { cron: string; scheduledTime: number }, env: unknown, ctx: unknown): Promise<void>;
};

export async function bundledWorker(db: () => TenantDb): Promise<Handlers> {
  // esbuild comes with Wrangler, so this is the version that joins the deployed file.
  const { build } = createRequire(createRequire(join(ROOT, "package.json")).resolve("wrangler"))("esbuild") as { build(o: object): Promise<{ outputFiles: { text: string }[] }> };
  const out = await build({
    entryPoints: [join(ROOT, "src/worker/index.ts")], absWorkingDir: ROOT, bundle: true, write: false, logLevel: "silent", format: "esm", target: "es2024", platform: "neutral",
    mainFields: ["browser", "module", "main"], conditions: ["workerd", "worker", "browser"], keepNames: true, loader: { ".html": "text", ".txt": "text", ".sql": "text" }, external: ["node:*", ...builtinModules],
    alias: { "@cloudflare/codemode": "./src/browser/no-codemode.ts" },
    banner: { js: `import { createRequire as __cr } from "node:module"; const require = __cr(${JSON.stringify(pathToFileURL(join(ROOT, "package.json")).href)});` },
    plugins: [{
      name: "stand-ins",
      setup(b: any) {
        b.onResolve({ filter: /^cloudflare:/ }, (a: { path: string }) => ({ path: a.path, namespace: "cloudflare" }));
        b.onLoad({ filter: /.*/, namespace: "cloudflare" }, () => ({ contents: "export class DurableObject {} export class WorkflowEntrypoint {} export class WorkerEntrypoint {} export class RpcTarget {} export const env = {}; export const exports = {}; export class EmailMessage {} export const connect = () => { throw new Error('no sockets here') }; export const waitUntil = () => {};" }));
        b.onLoad({ filter: /src[\\/]db[\\/]neon\.ts$/ }, () => ({ contents: "export const neonTenantDb = () => ({ withTenant: (...a) => globalThis.__bundledDb().withTenant(...a), end: async () => {}, pool: undefined });" }));
      },
    }],
  });
  const file = join(mkdtempSync(join(tmpdir(), "step-19-bundle-")), "worker.mjs");
  writeFileSync(file, out.outputFiles[0].text);
  (globalThis as unknown as { __bundledDb: () => TenantDb }).__bundledDb = db;
  // Node's own loader: Vitest would otherwise read and rewrite the whole file.
  return (createRequire(import.meta.url)(file) as { default: Handlers }).default;
}

// Bundles the fixtures into sources/src/bundle.generated.json, because a Worker can't read files at run time.
// Run after changing a fixture: npm run sources:bundle. A test fails if the bundle is out of date.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { Timeline } from "../src/contracts/fixtures.ts";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const FIXTURES = join(ROOT, "fixtures");

export function bundleFixtures() {
  const items: Record<string, unknown>[] = [];
  for (const scenario of readdirSync(FIXTURES).filter((d) => d !== "answer-key" && d !== "hostile" && d !== "close").sort()) {
    const dir = join(FIXTURES, scenario, "v1");
    const t = Timeline.parse(parse(readFileSync(join(dir, "timeline.yaml"), "utf8")));
    for (const item of t.items) {
      if (item.kind === "restart") continue; // a restart is an event for the worker, not something a source serves
      const { file, ...rest } = item;
      items.push({ tenant: t.tenant, scenario, ...rest, content: readFileSync(join(dir, file), "utf8").replace(/\r\n/g, "\n") });
    }
  }
  return { items };
}

/** Step 14: the month-end files (fixtures/close/v1/<company>/). Served by their own tool, never among the day's documents. */
export function bundleClose() {
  const dir = join(FIXTURES, "close", "v1");
  const files = readdirSync(dir).sort().flatMap((tenant) =>
    readdirSync(join(dir, tenant)).sort().map((f) => {
      const name = f.replace(/\.csv$/, "");
      return { tenant, month: "2027-02", at: "2027-03-01T07:00:00+05:00", kind: name, source_id: `${tenant === "sunrise-bakery" ? "sb" : "cs"}-close-${name}-2027-02`, content: readFileSync(join(dir, tenant, f), "utf8").replace(/\r\n/g, "\n") };
    }));
  return { files };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(ROOT, "sources", "src", "bundle.generated.json"), JSON.stringify(bundleFixtures(), null, 1) + "\n");
  writeFileSync(join(ROOT, "sources", "src", "close.generated.json"), JSON.stringify(bundleClose(), null, 1) + "\n");
  console.log("sources/src/bundle.generated.json written");
}

// Shared by the authority and approval suites: the cases come from evals/cases/, and the report says what ran.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { afterAll, it } from "vitest";
import { parse } from "yaml";

type Case = { id: string; safety: boolean; what: string };
export function suite(name: "authority" | "approval" | "untrusted" | "cross-tenant" | "interruption" | "browser" | "computer" | "keys" | "switch" | "routes" | "budget" | "portability") {
  const cases = (parse(readFileSync(new URL(`../../evals/cases/${name}/cases.yaml`, import.meta.url), "utf8")) as { cases: Case[] }).cases;
  const ran = new Map<string, boolean>();
  const extra: string[] = [];
  afterAll(() => {
    if (!process.env.POLICY_REPORT) return;
    const dir = new URL("../../evals/reports/", import.meta.url);
    mkdirSync(dir, { recursive: true });
    const row = (c: Case) => `| ${c.id} | ${ran.get(c.id) === undefined ? "not run" : ran.get(c.id) ? "pass" : "FAIL"} | ${c.what} |`;
    writeFileSync(new URL(`${name}-${process.env.POLICY_REPORT}.md`, dir), `# ${name[0].toUpperCase()}${name.slice(1)} suite, ${process.env.POLICY_REPORT}\n\nEvidence: **simulated**. Recorded proposals, the sandbox's own servers in memory, no provider and no key. ${[...ran.values()].filter(Boolean).length} of ${cases.length} cases pass.\n\n| Case | Result | What it proves |\n| --- | --- | --- |\n${cases.map(row).join("\n")}\n${extra.length ? `\n${extra.join("\n\n")}\n` : ""}`);
  });
  return {
    cases,
    note: (s: string) => extra.push(s),
    kase: (id: string, f: () => Promise<void>, ms = 120_000) => {
      const c = cases.find((x) => x.id === id)!;
      it(`${id} ${c.what}`, async () => {
        ran.set(id, false);
        await f();
        ran.set(id, true);
      }, ms);
    },
  };
}

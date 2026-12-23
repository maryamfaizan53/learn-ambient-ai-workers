// The classmate session script (npm run session:inbox): each of the three items has a decision to make, and the time it
// reports is the product's own, from opening the item to deciding. The decisions here are a test's, not evidence.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { ITEMS, prepare } from "../../scripts/inbox-session.ts";
import { decide } from "../../src/inbox/actions.ts";
import { itemView, workList, type Viewer } from "../../src/inbox/inbox.ts";

const NADIA: Viewer = { companyId: "sunrise-bakery", userId: "u-nadia", role: "owner" };

describe("the inbox review session", () => {
  for (const x of ITEMS)
    it(`"${x.name}" waits for a decision, with a checked option and a measured review`, async () => {
      let t = 0;
      const p = await prepare(x, () => t);
      const waiting = (await workList(p.inbox, NADIA)).filter((l) => l.state === "waiting");
      expect(waiting).toHaveLength(1);
      const v = (await itemView(p.inbox, NADIA, waiting[0].id))!;
      expect(v.decision!.options.length).toBeGreaterThan(0);
      expect(v.decision!.options.every((o) => !o.unchecked)).toBe(true);
      t = 42_000;
      expect((await decide(p.inbox, NADIA, waiting[0].id, v.revision, v.decision!.options[0].id)).ok).toBe(true);
      expect((await p.records.reviews(NADIA.companyId))[0].reviewMs).toBe(42_000);
    }, 60_000);

  it("refuses to run without a person at the keyboard", () => {
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/inbox-session.ts"], { cwd: new URL("../..", import.meta.url), encoding: "utf8", input: "c\n", env: { PATH: process.env.PATH ?? "" }, timeout: 60_000 });
    expect(r.stderr).toMatch(/a person has to review the items/);
    expect(r.status).toBe(1);
  }, 70_000);
});

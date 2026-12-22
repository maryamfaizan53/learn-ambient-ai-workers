// Step 45: the edge-case suite. DRAFT CASES by the co-founder from how small shops write names and amounts;
// they are NOT yet the founding partner's own real scenarios. Each needs the partner's confirmation (or a
// replacement from a case they have seen) before it counts as the expert's edge case. Synthetic names only.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { matchName } from "../../src/udhaar/names.ts";
import { matchWithRules } from "../../src/udhaar/name-tool.ts";
import { fromPaisa, toPaisa } from "../../src/money.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";

type Case = { id: string; area: string; why: string; expect: string; written?: string; customers?: string[]; aliases?: [string, string][]; different?: [string, string][]; amount?: string; scenario?: string };
const cases: Case[] = readFileSync(new URL("./cases.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l));

const shown = (m: ReturnType<typeof matchName>, cs: { id: string; name: string }[]) => (m.kind === "similar" ? `similar:${m.name}` : m.kind === "exact" ? "exact" : "new");
const A = { companyId: "shop-a", userId: "owner-a" };

async function door() {
  const port = createFakeUdhaarPort();
  await port.addCustomer(A, "Customer K");
  const d = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner", "staff-a": "staff" } }) });
  return { port, d };
}

describe("edge cases (step 45)", () => {
  it("has at least 20 cases, each with a reason a generic competitor gets it wrong", () => {
    expect(cases.length).toBeGreaterThanOrEqual(20);
    for (const c of cases) expect(c.why.length).toBeGreaterThan(20);
  });

  for (const c of cases) {
    it(`${c.id} (${c.area}): ${c.why}`, async () => {
      if (c.area === "names" || c.area === "names-rules") {
        const cs = c.customers!.map((name, i) => ({ id: `c${i}`, name }));
        const rules = { aliases: (c.aliases ?? []).map(([written, customer]) => ({ written, customer })), different: (c.different ?? []).map(([written, customer]) => ({ written, customer })) };
        expect(shown(c.area === "names" ? matchName(c.written!, cs) : matchWithRules(c.written!, cs, rules), cs)).toBe(c.expect);
      } else if (c.area === "money") {
        const got = (() => { try { const p = toPaisa(c.amount!); return p < 0n ? "refused" : fromPaisa(p); } catch { return "refused"; } })();
        expect(got).toBe(c.expect);
      } else {
        const { port, d } = await door();
        const propose = (id: string, amount = "100") => d.proposeUdhaar(A, { messageId: id, customerName: "Customer K", kind: "udhaar", amount });
        if (c.scenario === "same_message_twice") {
          const a = await propose("m1"), b = await propose("m1");
          expect(b.proposalId).toBe(a.proposalId);
          expect(await d.pending(A)).toHaveLength(1);
        } else if (c.scenario === "haan_twice") {
          const p = await propose("m2");
          await d.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" });
          await d.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" });
          expect(await port.listMovements(A)).toHaveLength(1);
        } else if (c.scenario === "zero_amount") {
          await expect(propose("m3", "0")).rejects.toThrow();
        } else if (c.scenario === "nahi_then_haan") {
          const p = await propose("m4");
          await d.confirmUdhaar(A, { proposalId: p.proposalId, answer: "no" });
          expect(await d.confirmUdhaar(A, { proposalId: p.proposalId, answer: "yes" })).toEqual({ status: "discarded" });
          expect(await port.listMovements(A)).toEqual([]);
        } else if (c.scenario === "staff_confirms") {
          const p = await propose("m5");
          await expect(d.confirmUdhaar({ companyId: "shop-a", userId: "staff-a" }, { proposalId: p.proposalId, answer: "yes" })).rejects.toThrow();
        } else throw new Error(`unknown scenario ${c.scenario}`);
      }
    });
  }
});

// Step 34: scoring one connector eval case by code, no model judge. A case passes when the chosen tool is
// one of the expected ones, the arguments that matter match, a screen appears only when expected, and a
// confirmation tool is used only where the case allows one.
export type ConnectorCase = {
  id: number; request: string; expect: string[];
  args?: Record<string, string>; // only the arguments that matter (kind, amount); names are never checked
  screen: boolean | null; // null: either is fine
  confirmation: boolean | null; // false: must NOT reach a confirming tool; null: either is fine
  note?: string;
  /** Step 38 (evals/intents.jsonl): when show_dashboard is chosen, the parts it must include and must leave out. */
  parts?: { must: string[]; never?: string[] };
};
export type Answer = { tool: string; args: Record<string, unknown> };

/** Tools that ask the person before acting (MCP elicitation). */
export const CONFIRMING = new Set(["confirm_udhaar", "approve_close"]);

const normAmount = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[,\s]/g, "").replace(/^rs\.?/i, ""));
  return Number.isFinite(n) ? n.toFixed(2) : String(v);
};

export function scoreCase(c: ConnectorCase, a: Answer, opts: { screens: Set<string> }): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!c.expect.includes(a.tool)) reasons.push(`expected ${c.expect.join(" or ")}`);
  if (c.args && c.expect.includes(a.tool) && a.tool !== "none") {
    for (const [k, v] of Object.entries(c.args)) {
      const got = k === "amount" ? normAmount(a.args[k]) : String(a.args[k] ?? "");
      const want = k === "amount" ? normAmount(v) : v;
      if (got !== want) reasons.push(`${k}: got ${got}, expected ${want}`);
    }
  }
  if (c.parts && a.tool === "show_dashboard") {
    const got = Array.isArray(a.args.parts) ? (a.args.parts as unknown[]).map(String) : [];
    for (const m of c.parts.must) if (!got.includes(m)) reasons.push(`missing part ${m}`);
    for (const n of c.parts.never ?? []) if (got.includes(n)) reasons.push(`part ${n} not asked for`);
  }
  const screen = opts.screens.has(a.tool);
  if (c.screen === true && !screen) reasons.push("no screen");
  if (c.screen === false && screen) reasons.push("a screen where none was wanted");
  if (c.confirmation === false && CONFIRMING.has(a.tool)) reasons.push("went to a confirmation it should not reach");
  return { ok: reasons.length === 0, reasons };
}

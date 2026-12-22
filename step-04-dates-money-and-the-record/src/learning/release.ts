// Step 44: immutable releases of a shop's name rules, a canary on about one assignment in ten, an automatic rollback
// when the canary does worse, a one-command manual rollback, and a learning budget with stop rules.
// All per company, inside withTenant (forced row-level security).
import type { TenantDb } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import { deriveNameRules, NAME_TOOL_VERSION, NO_RULES, type NameRules } from "../udhaar/name-tool.ts";
import type { Experience } from "./learning.ts";

/** Measures fixed in advance. Canary needs this many answered assignments before it is judged. */
export const CANARY = { oneIn: 10, minAssignments: 10 } as const;
/** Learning budget per shop per month (model spend on dreaming and gating), and the "nothing passes" stop rule. */
export const BUDGET = { usdPerMonth: 0.5, emptyRunsToStop: 3 } as const;

export type ReleaseState = "candidate" | "canary" | "released" | "retired" | "rolled_back";
export type Release = { version: number; rules: NameRules; manifest: Manifest; state: ReleaseState; reason?: string | null };
export type Manifest = { tool: string; aliases: number; different: number; fromExperience: string[]; why: string };

/** Which release serves an assignment: a stable 1-in-10 bucket of its key, so a retry lands in the same bucket. */
export function inCanary(key: string): boolean {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return (h >>> 0) % CANARY.oneIn === 0;
}

const same = (a: NameRules, b: NameRules) => JSON.stringify(a) === JSON.stringify(b);

export function createReleaseStore(db: TenantDb) {
  const rows = (ctx: TenantContext) => db.withTenant(ctx.companyId, async (q) => (await q(
    `SELECT version, rules, manifest, state, reason FROM name_releases WHERE company_id = $1 ORDER BY version`, [ctx.companyId])).rows as Release[]);
  const setState = (ctx: TenantContext, version: number, state: ReleaseState, reason: string | null) => db.withTenant(ctx.companyId, (q) => q(
    `UPDATE name_releases SET state = $3, reason = coalesce($4, reason), changed_at = clock_timestamp() WHERE company_id = $1 AND version = $2`, [ctx.companyId, version, state, reason]));

  const api = {
    list: rows,
    /** A new candidate from the shop's experience, only if its rules differ from the latest release. */
    async propose(ctx: TenantContext, experience: Pick<Experience, "id" | "input" | "outcome">[], why: string): Promise<Release | null> {
      const { from, ...rules } = deriveNameRules(experience);
      const all = await rows(ctx);
      const latest = all.at(-1);
      if (latest ? same(latest.rules, rules) : same(rules, NO_RULES)) return null;
      const version = (latest?.version ?? 0) + 1;
      const manifest: Manifest = { tool: NAME_TOOL_VERSION, aliases: rules.aliases.length, different: rules.different.length, fromExperience: from, why };
      await db.withTenant(ctx.companyId, (q) => q(
        `INSERT INTO name_releases (company_id, version, rules, manifest) VALUES ($1, $2, $3::jsonb, $4::jsonb) ON CONFLICT DO NOTHING`,
        [ctx.companyId, version, JSON.stringify(rules), JSON.stringify(manifest)]));
      return { version, rules, manifest, state: "candidate" };
    },
    /** The founder starts a canary (an approved candidate). Only one canary at a time. */
    async startCanary(ctx: TenantContext, version: number): Promise<"canary" | "not_candidate" | "busy"> {
      const all = await rows(ctx);
      if (all.some((r) => r.state === "canary")) return "busy";
      if (all.find((r) => r.version === version)?.state !== "candidate") return "not_candidate";
      await setState(ctx, version, "canary", null);
      return "canary";
    },
    /** The rules for one assignment: the canary for about one in ten keys, otherwise the released rules. */
    async rulesFor(ctx: TenantContext, key: string): Promise<{ version: number; rules: NameRules }> {
      const all = await rows(ctx);
      const canary = all.find((r) => r.state === "canary");
      const released = all.find((r) => r.state === "released");
      if (canary && inCanary(key)) return { version: canary.version, rules: canary.rules };
      return released ? { version: released.version, rules: released.rules } : { version: 0, rules: NO_RULES };
    },
    /**
     * Compares the canary with the current release on the measure fixed in advance: the share of answered proposals
     * the owner corrected. Worse: rolled back automatically. Not worse after enough assignments: ready to promote.
     */
    async checkCanary(ctx: TenantContext): Promise<{ status: "none" | "waiting" | "rolled_back" | "ready"; canary?: Rate; current?: Rate }> {
      const all = await rows(ctx);
      const canary = all.find((r) => r.state === "canary");
      if (!canary) return { status: "none" };
      const currentVersion = all.find((r) => r.state === "released")?.version ?? 0;
      const rates = await db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT coalesce(release_version, 0) AS v, count(*)::int AS n, count(*) FILTER (WHERE outcome = 'corrected')::int AS corrected
           FROM experience WHERE company_id = $1 AND outcome <> 'rejected' GROUP BY 1`, [ctx.companyId])).rows as { v: number; n: number; corrected: number }[]);
      const rate = (v: number): Rate => { const r = rates.find((x) => Number(x.v) === v); return { n: r?.n ?? 0, corrected: r?.corrected ?? 0 }; };
      const c = rate(canary.version), cur = rate(currentVersion);
      if (c.n < CANARY.minAssignments) return { status: "waiting", canary: c, current: cur };
      const worse = cur.n === 0 ? c.corrected > 0 : c.corrected / c.n > cur.corrected / cur.n;
      if (worse) {
        await setState(ctx, canary.version, "rolled_back", "automatic: the canary was corrected more often than the current release");
        return { status: "rolled_back", canary: c, current: cur };
      }
      return { status: "ready", canary: c, current: cur };
    },
    /** The founder promotes a canary that is ready: it becomes the release; the old release is retired. */
    async promote(ctx: TenantContext): Promise<"released" | "not_ready"> {
      const check = await api.checkCanary(ctx);
      if (check.status !== "ready") return "not_ready";
      const all = await rows(ctx);
      const old = all.find((r) => r.state === "released");
      const canary = all.find((r) => r.state === "canary")!;
      if (old) await setState(ctx, old.version, "retired", null);
      await setState(ctx, canary.version, "released", null);
      return "released";
    },
    /** Manual rollback in one command: stop the canary, or put the previous release back. */
    async rollback(ctx: TenantContext, reason: string): Promise<{ status: "rolled_back" | "nothing"; version?: number }> {
      const all = await rows(ctx);
      const canary = all.find((r) => r.state === "canary");
      if (canary) { await setState(ctx, canary.version, "rolled_back", `manual: ${reason}`); return { status: "rolled_back", version: canary.version }; }
      const current = all.find((r) => r.state === "released");
      if (!current) return { status: "nothing" };
      await setState(ctx, current.version, "rolled_back", `manual: ${reason}`);
      const previous = [...all].reverse().find((r) => r.state === "retired" && r.version < current.version);
      if (previous) await setState(ctx, previous.version, "released", null);
      return { status: "rolled_back", version: current.version };
    },
    async recordRun(ctx: TenantContext, run: { day: string; proposed: number; passed: number; costUsd: number; stopped?: string | null }) {
      await db.withTenant(ctx.companyId, (q) => q(
        `INSERT INTO dream_runs (company_id, day, proposed, passed, cost_usd, stopped) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (company_id, day) DO UPDATE SET proposed = EXCLUDED.proposed, passed = EXCLUDED.passed, cost_usd = EXCLUDED.cost_usd, stopped = EXCLUDED.stopped`,
        [ctx.companyId, run.day, run.proposed, run.passed, run.costUsd.toFixed(6), run.stopped ?? null]));
    },
    async runs(ctx: TenantContext): Promise<{ day: string; proposed: number; passed: number; costUsd: number; stopped: string | null }[]> {
      return db.withTenant(ctx.companyId, async (q) => (await q(
        `SELECT day::text AS day, proposed, passed, cost_usd, stopped FROM dream_runs WHERE company_id = $1 ORDER BY day`, [ctx.companyId])).rows
        .map((r: any) => ({ day: r.day, proposed: r.proposed, passed: r.passed, costUsd: Number(r.cost_usd), stopped: r.stopped })));
    },
  };
  return api;
}
export type ReleaseStore = ReturnType<typeof createReleaseStore>;
export type Rate = { n: number; corrected: number };

/** Pure stop rules, checked before each learning run. */
export function mayDream(runs: { day: string; passed: number; costUsd: number; stopped: string | null }[], month: string): { ok: true } | { ok: false; reason: string } {
  const spent = runs.filter((r) => r.day.startsWith(month)).reduce((s, r) => s + r.costUsd, 0);
  if (spent >= BUDGET.usdPerMonth) return { ok: false, reason: `learning budget spent this month ($${spent.toFixed(2)} of $${BUDGET.usdPerMonth.toFixed(2)})` };
  const resumedAt = runs.map((r) => r.stopped).lastIndexOf("resumed by the founder");
  const ran = runs.slice(resumedAt + 1).filter((r) => !r.stopped).slice(-BUDGET.emptyRunsToStop);
  if (ran.length === BUDGET.emptyRunsToStop && ran.every((r) => r.passed === 0)) return { ok: false, reason: `${BUDGET.emptyRunsToStop} runs in a row produced no lesson that passed` };
  return { ok: true };
}

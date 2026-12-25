// The weekly report (step 25), computed in code from usage rows and sign-up dates, so it can be tested.
// Definitions are the co-founder's DRAFT until venture/docs/metrics.md is the founder's:
// - active company: at least one accepted entry in the week;
// - activated: at least 5 accepted entries within 7 days of sign-up (draft threshold);
// - retention: share of a sign-up week's cohort active in a later week;
// - accepted without correction: entry jobs whose outcome is "accepted" over all entry jobs with an outcome.
export type ReportRow = { companyId: string; kind: string; outcome: string | null; costUsd: number; createdAt: string };
export type Shop = { companyId: string; signedUpAt: string };

const WEEK = 7 * 24 * 3600 * 1000;
const weekStart = (iso: string) => { const d = new Date(iso); const day = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10); };

export function weeklyReport(rows: ReportRow[], shops: Shop[], activationEntries = 5) {
  const accepted = rows.filter((r) => r.kind === "entry" && r.outcome === "accepted");
  const weeks = [...new Set(rows.map((r) => weekStart(r.createdAt)))].sort();
  const activeByWeek = Object.fromEntries(weeks.map((w) => [w, new Set(accepted.filter((r) => weekStart(r.createdAt) === w).map((r) => r.companyId))]));
  const activated = shops.filter((s) => accepted.filter((r) => r.companyId === s.companyId && +new Date(r.createdAt) - +new Date(s.signedUpAt) <= WEEK).length >= activationEntries);
  const cohorts: Record<string, Record<string, number>> = {};
  for (const s of shops) {
    const c = weekStart(s.signedUpAt);
    cohorts[c] ??= {};
    for (const w of weeks) if (w >= c && activeByWeek[w].has(s.companyId)) cohorts[c][w] = (cohorts[c][w] ?? 0) + 1;
  }
  const cohortSize = (c: string) => shops.filter((s) => weekStart(s.signedUpAt) === c).length;
  const judged = rows.filter((r) => r.kind === "entry" && r.outcome);
  const jobs = rows.length;
  const cost = rows.reduce((s, r) => s + r.costUsd, 0);
  return {
    weeks: weeks.map((w) => ({ week: w, activeCompanies: activeByWeek[w].size, jobs: rows.filter((r) => weekStart(r.createdAt) === w).length })),
    activation: { activated: activated.length, of: shops.length },
    retention: Object.entries(cohorts).map(([c, byWeek]) => ({ cohort: c, size: cohortSize(c), activeShare: Object.fromEntries(Object.entries(byWeek).map(([w, n]) => [w, n / cohortSize(c)])) })),
    jobs,
    costPerJobUsd: jobs ? cost / jobs : 0,
    acceptedWithoutCorrection: judged.length ? judged.filter((r) => r.outcome === "accepted").length / judged.length : null,
  };
}

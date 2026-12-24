// Step 10: how the worker introduces itself, and who sets its limits. MY DESIGN CALL (NOTES.md, Decisions, option B, 23
// Dec 2026): one clear address for the company, and a name and a purpose for each duty. Every message says it comes from
// an AI worker, for which company, and how to reach Nadia. A reply goes to Nadia too and is kept in the worker's record,
// and the worker commits to nothing without her approval. Nadia sets the spending limits; at one it stops at once and asks.
// The names below are the academy's defaults for my rule "each duty its own name and purpose"; changing one is one line.
export type Introduction = {
  status: "pending-design-call" | "decided";
  /** The worker's name at the company. Never a person's name. */
  name: string | null;
  address_per: "company" | "duty" | null;
  /** Each duty's own name, and what it does in a few words. A duty that isn't here sends nothing. */
  duties: Record<string, { name: string; purpose: string }>;
  /** The signature, with {worker}, {purpose}, {company}, {person} and {contact} filled in by code. Code checks what it says. */
  signature: string | null;
  replies_to: "worker" | "person" | "both" | null;
  limits_set_by: "ledger-desk" | "owner" | "price-rule" | null;
  at_limit: "stop-and-ask" | "wait-until-tomorrow";
};

export const INTRODUCTION: Introduction = {
  status: "decided",
  name: "Ledger Desk bookkeeping worker",
  address_per: "company",
  duties: {
    "watch-bills": { name: "Bills Worker", purpose: "watching bills and payment deadlines" },
    "morning-brief": { name: "Morning Brief Worker", purpose: "writing the morning brief" },
    "chase-missing": { name: "Documents Worker", purpose: "asking for missing receipts and statements" },
    "keep-close-moving": { name: "Month-End Worker", purpose: "keeping the monthly close on time" },
  },
  signature: "{worker}, {company}\nI am an AI worker, not a person. My job here is {purpose}. I can't agree to anything without {person}'s approval. To reach {person}: {contact}",
  replies_to: "both",
  limits_set_by: "owner",
  at_limit: "stop-and-ask",
};

export type Limits = { task_usd: number; duty_day_usd: number; company_month_usd: number };
/** Starting limits, until the owner sets hers (limits.ts). A task on the reference day cost well under a cent, so these stop only a runaway. */
export const STARTING_LIMITS: Limits = { task_usd: 0.05, duty_day_usd: 0.25, company_month_usd: 5 };

/** The name a duty's message carries. */
export function workerFor(i: Introduction, duty: string): { name: string; purpose: string } {
  if (i.status !== "decided") throw new Error("the worker's introduction is a pending design call: no email leaves");
  if (!Object.hasOwn(i.duties, duty)) throw new Error(`the duty ${duty} has no name to introduce itself with: no email leaves`);
  return i.duties[duty];
}

/** The signature as sent, or why it isn't honest enough to send. */
export function signatureFor(i: Introduction, who: { company: string; person: string; contact: string }, duty: string): string {
  const w = workerFor(i, duty);
  if (!i.signature) throw new Error("the worker has no signature: no email leaves");
  const all: Record<string, string> = { worker: w.name, purpose: w.purpose, ...who };
  const s = i.signature.replace(/\{(\w+)\}/g, (m, k: string) => all[k] ?? m);
  // A rail: every message says it is an AI worker, for which company, and who to contact for a person.
  if (!/\bAI worker\b/i.test(s) || !/not a person/i.test(s)) throw new Error("the signature must say it is an AI worker, not a person");
  for (const [what, v] of Object.entries({ worker: w.name, ...who })) if (!s.includes(v)) throw new Error(`the signature must name the ${what}`);
  return s;
}

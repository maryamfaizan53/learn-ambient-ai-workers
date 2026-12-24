// MY DESIGN CALL (step 5, NOTES.md, Decisions): how much can a duty say? Nadia sets the routine part in her own words: when
// the brief comes, which suppliers I watch and how she is told. The safety part stays fixed: approvals, payroll and payment
// safety, privacy, the budget, quiet hours and the level. The books close's date is Imran's: he proposes it, and she
// still confirms (a rail). Words I can't hold in a field get a question, never a guess.
import type { DutyField } from "./schema.ts";

export type FieldRules = {
  status: "pending-design-call" | "decided";
  owner_words: DutyField[];
  hidden_defaults: DutyField[];
  accountant_only: DutyField[];
  /** Fields only the accountant sets on one kind of duty. */
  accountant_only_on: Record<string, DutyField[]>;
  unmappable: "refuse-and-explain" | "ask-the-owner";
};

export const FIELD_RULES: FieldRules = {
  status: "decided",
  owner_words: ["title", "instruction", "kind", "scope", "schedule", "sources", "events", "deadline", "stop_condition", "notify"],
  hidden_defaults: ["quiet_hours", "budget", "target_level", "approval_needed_for"],
  accountant_only: [],
  accountant_only_on: { "keep-close-moving": ["deadline"] },
  unmappable: "ask-the-owner",
};

/** Accounting rules no duty holds: they are Imran's, whoever asks the worker to change them. */
export const ACCOUNTANT_TOPICS = /\b(categor(y|ies|i[sz]e\w*)|reconcil\w*|chart of accounts|(clos(e|ing)|books?)[^.!?\n]{0,20}\b(date|deadline|tareekh))\b/i;

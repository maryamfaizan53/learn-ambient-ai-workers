// The founder's step 5 design call: how much can a duty say? Which fields the shop owner may set in words, which keep
// safe defaults she never sees, which only the accountant may propose (the owner still confirms: a rail), and what the
// worker does with an instruction it can't map to a field.
//
// Until the call is written in NOTES.md and committed, the status stays pending and the conservative default below
// applies: the owner may say the scope, schedule, sources, deadline, stop condition and how to be told; everything else
// keeps its default; an instruction that maps to no field is refused with an explanation, never guessed.
import type { DutyField } from "./schema.ts";

export type FieldRules = {
  status: "pending-design-call" | "decided";
  owner_words: DutyField[];
  hidden_defaults: DutyField[];
  accountant_only: DutyField[];
  unmappable: "refuse-and-explain" | "ask-the-owner";
};

export const FIELD_RULES: FieldRules = {
  status: "pending-design-call",
  owner_words: ["title", "instruction", "kind", "scope", "schedule", "sources", "events", "deadline", "stop_condition", "notify"],
  hidden_defaults: ["quiet_hours", "budget", "target_level", "approval_needed_for"],
  accountant_only: [],
  unmappable: "refuse-and-explain",
};

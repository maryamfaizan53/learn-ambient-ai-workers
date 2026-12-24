// Step 14: what may run on the worker's computer. MY DESIGN CALL (NOTES.md): option B. The model may start an approved
// script and read files; it never writes code, and every figure comes from a tested script. Changing this file changes the
// call, so it is committed on its own.
export const COMPUTER_RULES = {
  status: "decided",
  decided_in: "step-14-the-workers-own-computer/NOTES.md",
  /** What the model may do: name an approved job, and read files in the working folder. */
  model: "approved-jobs-and-reading",
  /** How long the working folder's files are kept. */
  keep_days: 30,
  /** Only the folder's own files are kept: never a copy of the whole computer. */
  whole_machine_snapshot: false,
  /** A computer nobody has used for this long is stopped. */
  idle_minutes: 15,
  /** If it can't run on close day: no financial action, tell the owner at once, keep the work waiting. */
  cannot_run: "tell-the-owner-and-wait",
} as const;

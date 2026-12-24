// Step 13: who drives the browser. MY DESIGN CALL (NOTES.md): option C. Code does every sign-in and every submit; the
// model only reads the statement's text. A one-time code or a CAPTCHA waits five minutes for a person, then the duty
// stops and Nadia is told. Changing this file changes the call, so it is committed on its own.
export const BROWSER_RULES = {
  status: "decided",
  decided_in: "step-13-the-workers-own-browser/NOTES.md",
  /** What the model may do in the browser. It is given text and gives back figures; it holds no session and no tool. */
  model: "reads-only",
  /** How long a run waits for a person before it stops. */
  wait_minutes: 5,
  /** How often one run may ask for a person before it stops. */
  max_takeovers: 2,
} as const;

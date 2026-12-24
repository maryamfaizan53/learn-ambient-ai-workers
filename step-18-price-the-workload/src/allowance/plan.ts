// Step 18: MY DESIGN CALL (NOTES.md, Decisions, option B): monitoring is an add-on of Rs 500 a month, with a limit for each
// shop. The numbers are proposed and will change when the real cost is measured, so they live here and nowhere else. A
// customer with other numbers has a row in customer_allowances.
export const MONITORING = {
  pricePkr: "500.00",
  /** Checks in a calendar month. A check is one item the worker may ask a model about. */
  monthly: { monitoring: 100, email: 50 },
  warnAt: 0.8,
  /**
   * More checks for the rest of a month, only with the owner's yes. Not decided yet: my call says "an extra fee", and names
   * no amount. While it is null the page offers nothing, and critical alerts go on.
   */
  extra: { monitoring: 100, email: 50, feePkr: null as string | null },
} as const;

export type Kind = "monitoring" | "email";
export const KIND_WORDS: Record<Kind, string> = { monitoring: "monitoring checks", email: "email checks" };

/** What Nadia reads at the limit, in my words (NOTES.md). */
export const LIMIT_MESSAGE = "Is mahine monitoring ki limit poori ho gayi hai. Ghair zaroori checks rok diye hain. Critical safety alerts jari rahenge. Extra monitoring ke liye aapki approval chahiye.";
/** And at 80 percent. My call names no words for this one, so these are a draft. */
export const warnMessage = (kind: Kind, used: number, limit: number) => `Is mahine ke ${limit} ${KIND_WORDS[kind]} mein se ${used} istemal ho gaye hain. Limit poori hone par ghair zaroori checks ruk jayenge, magar critical safety alerts jari rahenge.`;

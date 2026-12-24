// Money as exact decimals: amounts travel as strings with two decimals ("500.00") and are
// added as integer paisa (bigint). Never a float.
export const AMOUNT_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;

export function toPaisa(amount: string): bigint {
  if (!AMOUNT_PATTERN.test(amount)) throw new Error(`not an amount: ${amount}`);
  const [whole, frac = ""] = amount.split(".");
  return BigInt(whole) * 100n + BigInt((frac + "00").slice(0, 2));
}

export function fromPaisa(p: bigint): string {
  const neg = p < 0n;
  const abs = neg ? -p : p;
  const s = `${abs / 100n}.${String(abs % 100n).padStart(2, "0")}`;
  return neg ? `-${s}` : s;
}

/** "5000.00" -> "Rs 5,000" (or "Rs 5,000.50"), for the owner's question. */
export function rupees(amount: string): string {
  const [whole, frac] = amount.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `Rs ${grouped}${frac && frac !== "00" ? "." + frac : ""}`;
}

// Is a new name probably an existing customer spelled another way? (Ahmed / Ahmad)
// Conservative: when in doubt the worker asks the owner; it never merges on its own.
export function norm(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z؀-ۿ ]/g, "").replace(/\s+/g, " ").trim();
}
function skeleton(s: string) {
  return norm(s).replace(/[aeiouy ]/g, "").replace(/(.)\1+/g, "$1");
}
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export type NameMatch = { kind: "exact"; id: string } | { kind: "similar"; id: string; name: string } | { kind: "new" };

export function matchName(name: string, customers: { id: string; name: string }[]): NameMatch {
  const n = norm(name);
  const exact = customers.find((c) => norm(c.name) === n);
  if (exact) return { kind: "exact", id: exact.id };
  // Only offer a merge when the names really look like one spelling of the same name: same first letter,
  // at least 4 letters, and either the same consonant skeleton (3+ consonants) or one letter different.
  // Short or different-start names are never offered: a wrong merge is worse than asking for a new customer.
  const similar = customers.find((c) => {
    const a = norm(c.name), b = n;
    if (a[0] !== b[0] || a.length < 4 || b.length < 4) return false;
    const sk = skeleton(c.name);
    return (sk.length >= 3 && sk === skeleton(name)) || distance(a, b) <= 1;
  });
  return similar ? { kind: "similar", id: similar.id, name: similar.name } : { kind: "new" };
}

// JSON between the Worker and its test database, keeping dates as dates (the Neon driver returns them that way too).
export function encode(v: unknown): string {
  return JSON.stringify(v, function (k, x) {
    const raw = (this as Record<string, unknown>)[k];
    return raw instanceof Date ? { $date: raw.toISOString() } : x;
  });
}
export const decode = (s: string): any => JSON.parse(s, (_k, x) => (x && typeof x === "object" && typeof x.$date === "string" ? new Date(x.$date) : x));

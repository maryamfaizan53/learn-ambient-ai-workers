// Step 16: a challenger beside the incumbent, on real events. The incumbent's answer is the only one the worker gets. The
// challenger's is kept for scoring and shown to nobody; if it fails, is refused or is slow, the work doesn't notice.
export type ShadowRow<T> = { at: string; key: string; incumbent: T | { refused: string }; challenger: T | { refused: string } };
type Out<T> = { ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string } };
type Ask<A extends unknown[], T> = (system: string, user: string, ...rest: A) => Promise<Out<T>>;

export function shadowed<A extends unknown[], T>(incumbent: Ask<A, T>, challenger: Ask<A, T>, o: { now(): string; keep(r: ShadowRow<T>): void; cap?: { requests: number } }) {
  let asked = 0;
  const waiting: Promise<void>[] = [];
  const kept = (r: Out<T>) => (r.ok ? structuredClone(r.value) : { refused: `${r.refusal.kind}: ${r.refusal.detail}` });
  const ask: Ask<A, T> = async (system, user, ...rest) => {
    const mine = await incumbent(system, user, ...rest);
    if (asked < (o.cap?.requests ?? Infinity)) {
      asked++;
      const at = o.now(), first = kept(mine);
      waiting.push((async () => challenger(system, user, ...rest))().then(kept, (e: unknown) => ({ refused: `failed: ${(e as Error).name}` })).then((c) => o.keep({ at, key: user, incumbent: first, challenger: c })));
    }
    return mine;
  };
  /** Waits for the answers still on their way, so a run can be scored. The worker itself never waits. */
  return { ask, settled: () => Promise.all(waiting).then(() => undefined) };
}

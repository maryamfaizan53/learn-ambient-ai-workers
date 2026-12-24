// The coordinator: one strongly consistent object per worker (a Durable Object in production) holding the
// day's model budget in TOKENS (founder, 13 Dec 2026: "mjhe free me karna hai sub": stay inside the free tier),
// day's model budget, one lock per company and period, and a stop switch that halts new work.
// The logic takes a small key-value store so it runs on a DO's storage or in memory for tests.
export interface Kv {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}
export function memoryKv(): Kv {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return structuredClone(m.get(k)) as T | undefined; },
    async put<T>(k: string, v: T) { m.set(k, structuredClone(v)); },
    async delete(k: string) { m.delete(k); },
  };
}

export class Coordinator {
  private kv: Kv;
  private opts: { dailyCap: number; perCompanyCap?: number };
  constructor(kv: Kv, opts: { dailyCap: number; perCompanyCap?: number }) { this.kv = kv; this.opts = opts; }

  /**
   * D2 (step 28, founder's "41a"): before a model call, may this shop use the model today? Refused when the
   * worker is stopped, when all shops together reached the daily cap, or when this shop reached its own cap,
   * so one busy shop can't use up the day for every other shop.
   */
  async allow(day: string, companyId: string): Promise<{ ok: true } | { ok: false; reason: "stopped" | "daily_cap" | "shop_cap" }> {
    if (!(await this.mayStart()).ok) return { ok: false, reason: "stopped" };
    if (((await this.kv.get<number>(`spend:${day}`)) ?? 0) >= this.opts.dailyCap) return { ok: false, reason: "daily_cap" };
    const per = this.opts.perCompanyCap;
    if (per !== undefined && ((await this.kv.get<number>(`spend:${day}:${companyId}`)) ?? 0) >= per) return { ok: false, reason: "shop_cap" };
    return { ok: true };
  }
  /** After a job: records what it really used, for the day and for the shop (even past a cap). */
  async record(day: string, companyId: string, tokens: number): Promise<void> {
    if (!(tokens > 0)) return;
    await this.kv.put(`spend:${day}`, ((await this.kv.get<number>(`spend:${day}`)) ?? 0) + tokens);
    await this.kv.put(`spend:${day}:${companyId}`, ((await this.kv.get<number>(`spend:${day}:${companyId}`)) ?? 0) + tokens);
  }

  async mayStart(): Promise<{ ok: true } | { ok: false; reason: string }> {
    const stopped = await this.kv.get<string>("stopped");
    return stopped ? { ok: false, reason: stopped } : { ok: true };
  }
  /** Records spend for a day; false (and nothing recorded) if stopped or over the budget. */
  async spend(day: string, amount: number): Promise<boolean> {
    if (!(await this.mayStart()).ok) return false;
    const key = `spend:${day}`;
    const so_far = (await this.kv.get<number>(key)) ?? 0;
    if (so_far + amount > this.opts.dailyCap) return false;
    await this.kv.put(key, so_far + amount);
    return true;
  }
  async lock(resource: string, holder: string): Promise<boolean> {
    const current = await this.kv.get<string>(`lock:${resource}`);
    if (current && current !== holder) return false;
    await this.kv.put(`lock:${resource}`, holder);
    return true;
  }
  async release(resource: string, holder: string): Promise<void> {
    if ((await this.kv.get<string>(`lock:${resource}`)) === holder) await this.kv.delete(`lock:${resource}`);
  }
  async stop(reason: string) { await this.kv.put("stopped", reason); }
  async resume() { await this.kv.delete("stopped"); }
}

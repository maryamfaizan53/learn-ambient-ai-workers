// A free plan's limits during a live recording: a minute's limit is waited out, a day's stops it with nothing lost, and
// neither is ever kept as a model's answer.
import { describe, expect, it } from "vitest";
import { patient, Stopped } from "../../scripts/patient.ts";

type R = { ok: true; value: number } | { ok: false; refusal: { kind: string; detail: string } };
const refused = (detail: string): R => ({ ok: false, refusal: { kind: "provider-error", detail } });
const of = (r: R) => (r.ok ? undefined : r.refusal);
const run = (answers: R[]) => {
  const slept: number[] = [];
  const wait = patient({ pauseMs: 10, sleep: async (ms) => void slept.push(ms) });
  return { slept, go: () => wait(async () => answers.shift()!, of) };
};

describe("patient: a live recording under a free plan's limits", () => {
  it("waits as long as the provider says, then asks again", async () => {
    const r = run([refused("429 rate limit reached, requests per minute. Please try again in 7s"), { ok: true, value: 1 }]);
    expect(await r.go()).toEqual({ ok: true, value: 1 });
    expect(r.slept).toEqual([8000, 10]);
  });
  it("stops at a daily limit, a wrong token, or a minute's limit that doesn't lift", async () => {
    await expect(run([refused("429 rate limit reached on requests per day (RPD): Limit 100")]).go()).rejects.toThrow(Stopped);
    await expect(run([refused("401 unauthorized")]).go()).rejects.toThrow(/token/);
    await expect(run(Array.from({ length: 6 }, () => refused("429 rate limit reached"))).go()).rejects.toThrow(/still rate limited/);
  });
  it("starts a call of several requests on an empty minute, and waits a whole minute after a limit", async () => {
    const slept: number[] = [];
    const wait = patient({ pauseMs: 10, restMs: 61_000, sleep: async (ms) => void slept.push(ms) });
    const answers = [{ ok: true, value: 1 }, refused("429 rate limit reached, requests per minute. Please try again in 7s"), { ok: true, value: 2 }, { ok: true, value: 3 }] as R[];
    await wait(async () => answers.shift()!, of);
    expect(await wait(async () => answers.shift()!, of, true)).toEqual({ ok: true, value: 2 });
    await wait(async () => answers.shift()!, of);
    expect(slept).toEqual([61_000, 61_000, 10, 10]);
  });
  it("gives back any other refusal: that one is the model's", async () => {
    const r: R = { ok: false, refusal: { kind: "schema", detail: "not JSON" } };
    expect(await run([r]).go()).toBe(r);
  });
});

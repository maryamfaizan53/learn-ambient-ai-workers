// A day whose live recording met a daily limit goes on the next day: it ends exactly as a day never interrupted, and no
// question is asked twice.
import { expect, it } from "vitest";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { continued, recorder, replayed, runDay, stopOnce, type DayModel } from "./run.ts";
import { standIn } from "./stand-in.ts";

function limited(max: number) {
  const s = standIn();
  const n = { asked: 0 };
  const count = <T>(f: () => Promise<T>): Promise<T> => {
    if (n.asked >= max) return Promise.reject(new Error("the provider's daily limit"));
    n.asked++;
    return f();
  };
  const m: DayModel = { classify: (a, b) => count(() => s.classify(a, b)), propose: (a, b) => count(() => s.propose(a, b)), ask: (a, b) => count(() => s.ask(a, b)) };
  return { m, n };
}

it("stops at the limit, keeps every answer, and goes on without asking one again", async () => {
  const whole = limited(Infinity);
  const wholeAnswers = {};
  const want = await runDay(await pgliteTenantDb(), recorder(whole.m, wholeAnswers));
  console.info(`requests in a day: ${whole.n.asked}`);

  const first = limited(3);
  const answers: Record<string, unknown> = {};
  const stop: { why?: string } = {};
  await runDay(await pgliteTenantDb(), recorder(stopOnce(first.m, stop), answers)).catch(() => undefined);
  expect(stop.why).toMatch(/daily limit/);
  expect(Object.keys(answers)).toHaveLength(3);

  const second = limited(Infinity);
  const had = structuredClone(answers);
  const got = await runDay(await pgliteTenantDb(), continued(recorder(second.m, answers), had));
  expect(got).toEqual(want);
  expect(answers).toEqual(wholeAnswers);
  expect(second.n.asked).toBe(whole.n.asked - 3);
  expect((await runDay(await pgliteTenantDb(), replayed(answers))).log).toEqual(want.log);
}, 120_000);

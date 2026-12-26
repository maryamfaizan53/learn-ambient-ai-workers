// Step 19: the clock of the deployed worker. It is the real time, except in the free trial (wrangler.free.jsonc), where the
// made-up bakery lives on 3 March 2027 and the worker has to stand on that day to see its mail. There the config names the day
// (MADE_UP_DAY) and the trial's helper sets where the day's clock began (MADE_UP_CLOCK). From there it runs on at real speed,
// so a lease still ends and work that waits is still taken up. Without MADE_UP_DAY nothing here can move the time.
import { z } from "zod";

const Began = z.strictObject({ real: z.string().datetime({ offset: true }), shown: z.string().datetime({ offset: true }) });

/** The worker's time now, in milliseconds. A made-up day with no clock is an error, never today's date by accident. */
export function clockOf(env: Record<string, unknown>, real: () => number = Date.now): () => number {
  if (env.MADE_UP_DAY === undefined) return real;
  let began: z.infer<typeof Began>;
  try {
    began = Began.parse(JSON.parse(String(env.MADE_UP_CLOCK)));
  } catch {
    throw new Error("the made-up day has no clock: run npm run free:check, which sets it");
  }
  if (!began.shown.startsWith(`${String(env.MADE_UP_DAY)}T`)) throw new Error("the clock isn't on the made-up day");
  const ahead = Date.parse(began.shown) - Date.parse(began.real);
  return () => real() + ahead;
}

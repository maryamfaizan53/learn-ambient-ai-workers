// Step 10: the one inbox item a limit makes. Its key is the limit and its period (this task, this duty today, this company
// this month), so whatever else stops at the same limit adds nothing. Written by code from the meter's figures.
import type { InboxEntry } from "../records/index.ts";
import { deliverAfterQuietHours } from "../triggers/quiet-hours.ts";
import { describeStop, type LimitStop } from "./spending.ts";

const QUIET = { from: "22:00", to: "07:00" };
const NEXT: Record<LimitStop["scope"], string> = {
  task: "This task goes on when you approve a higher limit at /limits.",
  duty: "It goes on when you approve a higher limit at /limits, or tomorrow, when a new day's limit starts. My other duties go on now.",
  company: "Everything goes on when you approve a higher limit at /limits, or next month, when a new month's limit starts.",
  check: "It goes on at the next wake.",
  none: "Nothing goes on until this company has a worker principal.",
};

export function stoppedEntry(s: LimitStop, about: string, now: string): InboxEntry {
  return {
    actionKey: `limit:${s.scope}:${s.key}`,
    taskId: null,
    revision: null,
    kind: "stopped",
    // The stale-options warning is always there: a later bank row may stop at this limit without a second item.
    text: `I ${describeStop(s)}. I was working on: ${about}. It waits; nothing was paid or sent. ${NEXT[s.scope]} Until then, don't act on the options in an open task: I haven't checked them against what arrived since.`,
    deliverAt: deliverAfterQuietHours(now, QUIET, false),
  };
}

export const switchedOffEntry = (now: string): InboxEntry => ({
  actionKey: `off:${new Date(Date.parse(now) + 5 * 3600_000).toISOString().slice(0, 10)}`,
  taskId: null,
  revision: null,
  kind: "stopped",
  text: "I am switched off here, so what arrives waits for me. Don't act on the options in an open task: I haven't checked them against what arrived since.",
  deliverAt: deliverAfterQuietHours(now, QUIET, false),
});

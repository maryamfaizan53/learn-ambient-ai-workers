// Step 35: the founder's two service levels (16 Dec 2026, "3. a"), measured from our own rows.
// 1. A reply to an entry within 1 minute: share of entry jobs with duration_ms <= 60,000.
// 2. The night list on time: the list for day D is queued by 12:45 AM Karachi (19:45 UTC on D), 15 minutes
//    after the 12:30 run, for every shop that had entries.
export const TARGETS = { replyWithinMs: 60_000, replyShare: 0.95, listLateAfterMinutes: 15, listShare: 0.95 } as const;

export function replyLevel(rows: Array<{ kind: string; durationMs?: number }>) {
  const timed = rows.filter((r) => r.kind === "entry" && typeof r.durationMs === "number");
  const fast = timed.filter((r) => (r.durationMs as number) <= TARGETS.replyWithinMs).length;
  const share = timed.length ? fast / timed.length : null;
  return { measured: timed.length, withinTarget: fast, share, met: share === null ? null : share >= TARGETS.replyShare };
}

/** lists: one per shop and day, `day` = the Karachi day the list covers, `queuedAt` = when it was queued (ISO). */
export function listLevel(lists: Array<{ day: string; queuedAt: string }>) {
  const onTime = lists.filter((l) => {
    const due = Date.parse(`${l.day}T19:30:00Z`) + TARGETS.listLateAfterMinutes * 60_000;
    return Date.parse(l.queuedAt) <= due;
  }).length;
  const share = lists.length ? onTime / lists.length : null;
  return { measured: lists.length, onTime, share, met: share === null ? null : share >= TARGETS.listShare };
}

/** A symptom alert: a level below its target, or no data where some was expected. Words only, no shop data. */
export function alerts(reply: ReturnType<typeof replyLevel>, list: ReturnType<typeof listLevel>): string[] {
  const out: string[] = [];
  if (reply.met === false) out.push(`Replies: only ${Math.round((reply.share ?? 0) * 100)}% within 1 minute (target ${TARGETS.replyShare * 100}%)`);
  if (list.met === false) out.push(`Night list: only ${Math.round((list.share ?? 0) * 100)}% on time (target ${TARGETS.listShare * 100}%)`);
  return out;
}

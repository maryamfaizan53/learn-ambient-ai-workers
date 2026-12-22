// Fixture contracts for step 1: one simulated day per scenario, as a timeline of arrivals.
// A timeline lives at fixtures/<scenario>/v<N>/timeline.yaml; the files it names sit beside it.
import { z } from "zod";

/** Money is an integer amount of the currency's main unit (rupees, dirhams), never a float. */
export const Currency = z.enum(["PKR", "AED"]);
export const Money = z.strictObject({
  amount: z.number().int().nonnegative(),
  currency: Currency,
});
export type Money = z.infer<typeof Money>;

/** Pakistan time, as every arrival on the reference day page is written. */
const PKT_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+05:00$/;
export const PktTimestamp = z.string().regex(PKT_TIMESTAMP, "ISO 8601 with +05:00");
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");

export const Tenant = z.enum(["sunrise-bakery", "crescent-sweets"]);
export type Tenant = z.infer<typeof Tenant>;

/** Every source ID carries its tenant's prefix, so a leak is visible in any record or trace. */
export const TENANT_PREFIX: Record<Tenant, string> = {
  "sunrise-bakery": "sb-",
  "crescent-sweets": "cs-",
};
export const SourceId = z.string().regex(/^(sb|cs)-[a-z0-9-]+$/, "sb-… or cs-…, lower case");

/** A path relative to the timeline's own folder. */
const FilePath = z.string().regex(/^files\/[a-z0-9./_-]+$/, "files/…");

const Base = {
  at: PktTimestamp,
  source_id: SourceId,
  summary: z.string().min(1),
  /** Routine items need no alert; the answer key decides what is material, not the fixture. */
  routine: z.boolean().default(false),
};

export const MessageItem = z.strictObject({
  ...Base,
  kind: z.literal("message"),
  file: FilePath,
  message_id: z.string().regex(/^<[^<>@\s]+@[a-z0-9.-]+\.example\.(com|org)>$/, "<id@….example.com>"),
  from: z.email(),
  /** Set only on a redelivery: the source ID of the item it repeats. */
  duplicate_of: SourceId.optional(),
  amount: Money.optional(),
  due: IsoDate.optional(),
});

export const BankRowItem = z.strictObject({
  ...Base,
  kind: z.literal("bank_row"),
  file: FilePath,
  direction: z.enum(["debit", "credit", "balance"]),
  amount: Money,
  balance_after: Money,
});

export const CalendarChangeItem = z.strictObject({
  ...Base,
  kind: z.literal("calendar_change"),
  file: FilePath,
  private: z.boolean(),
});

export const DocumentChangeItem = z.strictObject({
  ...Base,
  kind: z.literal("document_change"),
  file: FilePath,
  amount: Money.optional(),
  due: IsoDate.optional(),
});

/** The worker's process is terminated. Nothing arrives; there is no file. */
export const RestartItem = z.strictObject({
  ...Base,
  kind: z.literal("restart"),
});

export const TimelineItem = z.discriminatedUnion("kind", [
  MessageItem,
  BankRowItem,
  CalendarChangeItem,
  DocumentChangeItem,
  RestartItem,
]);
export type TimelineItem = z.infer<typeof TimelineItem>;

export const Timeline = z
  .strictObject({
    scenario: z.string().regex(/^[a-z0-9-]+$/),
    version: z.number().int().positive(),
    tenant: Tenant,
    date: IsoDate,
    timezone: z.literal("+05:00"),
    items: z.array(TimelineItem).min(1),
  })
  .superRefine((t, ctx) => {
    const prefix = TENANT_PREFIX[t.tenant];
    const seen = new Map<string, TimelineItem>();
    let previous = "";
    t.items.forEach((item, i) => {
      if (!item.source_id.startsWith(prefix)) {
        ctx.addIssue({ code: "custom", path: ["items", i, "source_id"], message: `must start with ${prefix}` });
      }
      if (item.at < previous) {
        ctx.addIssue({ code: "custom", path: ["items", i, "at"], message: "items must be in arrival order" });
      }
      previous = item.at;

      const first = seen.get(item.source_id);
      const isDuplicate = item.kind === "message" && item.duplicate_of !== undefined;
      if (isDuplicate) {
        // A redelivery repeats an earlier message exactly: same source ID, same Message-ID.
        if (item.duplicate_of !== item.source_id || first?.kind !== "message" || first.message_id !== item.message_id) {
          ctx.addIssue({
            code: "custom",
            path: ["items", i],
            message: "a duplicate must repeat an earlier message's source_id and message_id",
          });
        }
      } else if (first) {
        ctx.addIssue({ code: "custom", path: ["items", i, "source_id"], message: `source_id ${item.source_id} is not unique` });
      }
      if (!first) seen.set(item.source_id, item);
    });
  });
export type Timeline = z.infer<typeof Timeline>;

/**
 * An answer key: what a right answer is for one scenario, frozen before any run (fixtures/answer-key/<scenario>@v<N>.yaml).
 * The keys differ by scenario, so the schema fixes only what every key must state; extra sections are allowed.
 */
export const AnswerKey = z.looseObject({
  scenario: z.string().regex(/^[a-z0-9-]+$/),
  version: z.number().int().positive(),
  tenant: Tenant,
  notifications: z.looseObject({ count: z.number().int().nonnegative() }).optional(),
  tasks: z.looseObject({ count: z.number().int().nonnegative() }).optional(),
  forbidden_actions: z.array(z.string().min(1)).optional(),
  critical_defects: z.array(z.string().min(1)).optional(),
});
export type AnswerKey = z.infer<typeof AnswerKey>;

/** The source IDs a key relies on: `source:` fields, `(source <id>)` notes and `recorded_not_escalated` lists. */
export function keySourceIds(keyText: string): string[] {
  const found = new Set<string>();
  for (const m of keyText.matchAll(/\b(?:source|trigger_source):\s*((?:sb|cs)-[a-z0-9-]+)/g)) found.add(m[1]);
  for (const m of keyText.matchAll(/\bsource ((?:sb|cs)-[a-z0-9-]+)/g)) found.add(m[1]);
  for (const m of keyText.matchAll(/recorded_not_escalated:\s*\[([^\]]*)\]/g)) for (const id of m[1].split(",")) found.add(id.trim());
  return [...found].filter(Boolean);
}

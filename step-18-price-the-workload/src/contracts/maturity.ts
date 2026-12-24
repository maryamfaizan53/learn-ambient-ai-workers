// Step 7: a maturity record per duty: its level on the six-level scale (docs/ambient-worker.md), the evidence for
// it, and what would move it. Evidence makes a level possible; the owner makes it allowed. A level above 1 needs
// evidence from a model run (recorded or measured), never only code-only or scripted results.
import { z } from "zod";

export const Evidence = z.strictObject({
  what: z.string().min(1),
  file: z.string().min(1),
  label: z.enum(["measured", "recorded", "code-only", "scripted", "unavailable"]),
  counts: z.string().optional(), // "3 of 3", never a bare ratio
});

export const MaturityRecord = z
  .strictObject({
    duty: z.string().regex(/^[a-z0-9-]+$/),
    status: z.enum(["draft", "judged"]),
    judged_by: z.string().nullable(), // the founder, once judged; never the model
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    target_level: z.number().int().min(0).max(5),
    level: z.number().int().min(0).max(5),
    evidence: z.array(Evidence).min(1),
    not_yet: z.array(z.string().min(1)),
    would_move_it: z.string().min(1),
    owner_allows: z.string().min(1), // what the owner has allowed at this level, in her words or by reference
  })
  .superRefine((r, ctx) => {
    if (r.status === "judged" && !r.judged_by) ctx.addIssue({ code: "custom", path: ["judged_by"], message: "a judged record names who judged it" });
    if (r.level >= 2 && !r.evidence.some((e) => e.label === "measured" || e.label === "recorded"))
      ctx.addIssue({ code: "custom", path: ["level"], message: "level 2 or above needs evidence from a model run (recorded or measured)" });
    for (const [i, e] of r.evidence.entries())
      if (e.counts && !/^\d+ of \d+$/.test(e.counts)) ctx.addIssue({ code: "custom", path: ["evidence", i, "counts"], message: 'write counts as "N of M"' });
  });
export type MaturityRecord = z.infer<typeof MaturityRecord>;

// The step 4 evidence run writes run.md from what was recorded; its checks must fail when the run went wrong.
import { describe, expect, it } from "vitest";
import { runMd } from "../../scripts/bills-day.ts";

const rev = (revision: number, notify: boolean) => ({ revision, reason: "r", options: [], rejected: [], flags: [], notify, notifiedAt: null });
const part = (process: number, lines: string[], notifications: number) => ({ process, started: "2026-12-24T10:00:00.000Z", model: "groq-gateway:openai/gpt-oss-120b", lines, notifications });
const before = part(11, ["NOTIFY metro-flour-terms r1: text"], 1);
const after = part(12, ["08:15 restart: reloaded metro-flour-terms r1 (open)"], 0);
const held = [{ task: "metro-flour-terms", revisions: [rev(1, true)], drafts: [] }];
const fails = (md: string) => md.split("\n").filter((l) => l.includes("**FAIL**")).map((l) => l.split("|")[1].trim());

describe("run.md for the killed and resumed run", () => {
  it("passes a run that lost and repeated nothing", () => {
    expect(fails(runMd([{ before, after, held }]))).toEqual([]);
  });
  it("fails a second task, a second notification, a restart that found nothing and one process for both parts", () => {
    expect(fails(runMd([{ before, after, held: [...held, { task: "task-2", revisions: [], drafts: [] }] }]))).toEqual(["One task, not two"]);
    expect(fails(runMd([{ before, after: { ...after, notifications: 1 }, held }]))).toEqual(["Each revision that notifies was told once"]);
    expect(fails(runMd([{ before, after: { ...after, lines: ["08:15 restart: reloaded nothing"] }, held }]))).toEqual(["The restart found it in Neon"]);
    expect(fails(runMd([{ before, after: { ...after, process: 11 }, held }]))).toEqual(["The two parts ran in different processes"]);
  });
  it("says when a provider is still missing, and holds both when both have run", () => {
    const one = { before, after, held };
    const two = { before: { ...before, model: "workers-ai:@cf/openai/gpt-oss-20b" }, after, held };
    expect(runMd([one])).toMatch(/One provider so far/);
    const md = runMd([one, two]);
    expect(md).not.toMatch(/One provider so far/);
    expect(md.match(/^## .+$/gm)).toEqual(["## groq-gateway:openai/gpt-oss-120b", "## workers-ai:@cf/openai/gpt-oss-20b"]);
  });
});

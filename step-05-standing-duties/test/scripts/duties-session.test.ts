// The classmate session script (npm run session:duties): her words go through the real operations, a word that isn't a yes
// activates nothing, and it never runs without a person at the keyboard. The answers here are a test's, not evidence.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { runSession, type Io, type Session } from "../../scripts/duties-session.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

async function play(replies: string[], earlier?: { file: string; session: Session }) {
  let t = 0;
  const io: Io = { say: () => {}, ask: async () => { t += 30_000; return replies.shift()!; }, now: () => t };
  return runSession(createNeonDutyStore(await pgliteTenantDb()), io, "founder-practice", earlier);
}

describe("the duties session", () => {
  it("activates on her yes, keeps the later duties as drafts, accepts one proposal and declines the other", async () => {
    const s = await play(["haan", "haan", "haan", "haan", "haan", "nahi"]);
    expect(s.active.sort()).toEqual(["morning-brief", "watch-bills"]);
    expect(s.drafts.sort()).toEqual(["chase-missing", "keep-close-moving"]);
    expect([s.accepted.length, s.declined.length]).toEqual([1, 1]);
    expect([s.minutes_to_activate, s.messages_from_nadia]).toEqual([2, 6]);
  }, 60_000);

  it("a no activates nothing, and nothing is proposed from sources nobody watches", async () => {
    const s = await play(["nahi", "nahi", "haan", "haan"]);
    expect([s.active, s.proposals]).toEqual([[], []]);
  }, 60_000);

  it("a yes with conditions applies nothing; she is told why, answers again, and both replies are kept", async () => {
    const s = await play(["Haan, magar sirf emergency mein batana", "haan", "baad mein", "phir", "shayad", "haan", "haan", "haan", "nahi"]);
    expect(s.active).toEqual(["morning-brief"]);
    expect(s.duties.slice(0, 2).map((d) => d.result)).toEqual([expect.stringMatching(/answer only: haan/), "active"]);
    expect([s.duties.filter((d) => d.duty === "watch-bills").length, s.messages_from_nadia]).toEqual([3, 9]);
  }, 60_000);

  it("a proposal can be answered again, and a no with more words declines it and keeps the words", async () => {
    const s = await play(["haan", "haan", "haan", "haan", "Haan, lekin pehle meri approval lena", "haan", "Nahi, abhi approve mat karo. Pehle details dikhao."]);
    expect([s.accepted.length, s.declined.length, s.proposals.length, s.messages_from_nadia]).toEqual([1, 1, 3, 7]);
    expect(s.proposals[0].result).toMatch(/more than yes/);
    expect(s.proposals[2]).toMatchObject({ reply: expect.stringMatching(/details dikhao/), result: expect.stringMatching(/^declined.*kept the rest/) });
  }, 60_000);

  it("the proposals alone: duties come from her earlier session, and only the two proposals are asked", async () => {
    const first = await play(["haan", "han", "haan", "haan", "haan", "haan"]);
    const s = await play(["haan", "nahi"], { file: "duties-session-x.json", session: first });
    expect([s.duties_from, s.duties.length, s.messages_from_nadia]).toEqual(["duties-session-x.json", 0, 2]);
    expect(s.active.sort()).toEqual(["morning-brief", "watch-bills"]);
    expect([s.accepted.length, s.declined.length]).toEqual([1, 1]);
    // A duty she never activated isn't set up.
    const none = { ...first, duties: first.duties.map((d) => ({ ...d, result: "you said no; it stays a draft" })) };
    expect((await play([], { file: "y", session: none })).active).toEqual([]);
  }, 60_000);

  it("refuses to run without a keyboard", () => {
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "scripts/duties-session.ts"], { cwd: new URL("../..", import.meta.url), encoding: "utf8", input: "c\nhaan\n", env: { PATH: process.env.PATH ?? "" }, timeout: 60_000 });
    expect(r.stderr).toMatch(/a person has to type the answers/);
    expect(r.status).toBe(1);
  }, 70_000);
});

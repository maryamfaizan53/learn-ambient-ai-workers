// Her reply to a read-back: a yes only when it is alone, a no even with more words, and anything mixed is asked again.
import { describe, expect, it } from "vitest";
import { confirm, readReply, requestChange } from "../../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../../src/duties/nadia.ts";
import { createMemoryDutyStore } from "../../src/duties/store.ts";

const SAID: Record<ReturnType<typeof readReply>, string[]> = {
  yes: ["haan", "Yes.", "theek hai", "ji haan!"],
  no: ["nahi", "No.", "Nahi, is tajweez ko abhi approve mat karo. Pehle bills verify karke mujhe details dikhao.", "no, don't approve it, show me the bills first", "nahi, manzoor nahi"],
  unclear: ["Haan, magar sirf emergency mein", "baad mein", "no problem, go ahead", "nahi nahi, theek hai kar do", "No wait, yes", "", "not sure"],
};

describe("her reply", () => {
  for (const [is, all] of Object.entries(SAID)) for (const words of all) it(`"${words}" is ${is}`, () => expect(readReply(words)).toBe(is));

  it("only a plain yes applies anything, and each other reply is answered for what it was", async () => {
    const store = createMemoryDutyStore();
    const r = await requestChange(store, NADIA, NADIA_DUTIES[0].change, NADIA_DUTIES[0].words);
    if (!r.ok) throw new Error(r.reason);
    const say = async (words: string) => { const c = await confirm(store, NADIA, r.dutyId, r.version, words); return c.ok ? "active" : c.reason; };
    expect(await say(SAID.no[2])).toMatch(/you said no/);
    expect(await say(SAID.unclear[0])).toMatch(/more than yes/);
    expect(await say("baad mein")).toMatch(/yes or a no/);
    expect((await store.get(NADIA.orgId, r.dutyId))?.status).toBe("draft");
    expect(await say("haan")).toBe("active");
  });
});

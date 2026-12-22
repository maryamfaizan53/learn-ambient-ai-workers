// The contract every DoorStore must pass: where the door keeps waiting proposals, its decision log
// and its replies, so a restarted Durable Object loses nothing.
import { describe, expect, it } from "vitest";
import type { DoorStore, StoredProposal } from "../../src/dsor/store.ts";

const a = { companyId: "shop-a", userId: "owner-a" };
const b = { companyId: "shop-b", userId: "owner-b" };
const prop = (over: Partial<StoredProposal> = {}): StoredProposal => ({
  id: "shop-a:m1", messageId: "m1", name: "Customer One", kind: "udhaar", amount: "500.00",
  match: { kind: "new" }, state: "pending", ...over,
});

export function runDoorStoreContract(name: string, make: () => Promise<DoorStore>) {
  describe(`DoorStore contract: ${name}`, () => {
    it("keeps a proposal once per message and finds it by id", async () => {
      const s = await make();
      expect(await s.putProposal(a, prop())).toBe(true);
      expect(await s.putProposal(a, prop({ amount: "999.00" }))).toBe(false); // the first one stays
      expect((await s.getByMessage(a, "m1"))?.amount).toBe("500.00");
      expect((await s.getById(a, "shop-a:m1"))?.name).toBe("Customer One");
    });

    it("claims a pending proposal once: the second answer loses, another shop can't claim it", async () => {
      const s = await make();
      await s.putProposal(a, prop());
      expect(await s.claim(b, "shop-a:m1", "unknown")).toBe(false);
      const [x, y] = await Promise.all([s.claim(a, "shop-a:m1", "unknown"), s.claim(a, "shop-a:m1", "discarded")]);
      expect([x, y].filter(Boolean)).toHaveLength(1);
      expect((await s.getById(a, "shop-a:m1"))?.state).toBe(x ? "unknown" : "discarded");
    });

    it("lists pending proposals oldest first and updates state", async () => {
      const s = await make();
      await s.putProposal(a, prop());
      await s.putProposal(a, prop({ id: "shop-a:m2", messageId: "m2", name: "Customer Two" }));
      await s.setState(a, "shop-a:m1", "posted");
      expect((await s.listPending(a)).map((p) => p.messageId)).toEqual(["m2"]);
    });

    it("keeps a similar-name match", async () => {
      const s = await make();
      await s.putProposal(a, prop({ match: { kind: "similar", id: "c1", name: "Ahmed" } }));
      expect((await s.getByMessage(a, "m1"))?.match).toEqual({ kind: "similar", id: "c1", name: "Ahmed" });
    });

    it("appends decisions in order", async () => {
      const s = await make();
      await s.appendDecision(a, { at: "2026-12-14T10:00:00.000Z", operation: "propose_udhaar", userId: "owner-a", outcome: "allowed", ref: "x" });
      await s.appendDecision(a, { at: "2026-12-14T10:00:01.000Z", operation: "confirm_udhaar", userId: "owner-a", outcome: "intent", ref: "x" });
      expect((await s.listDecisions(a)).map((d) => d.outcome)).toEqual(["allowed", "intent"]);
    });

    it("remembers a reply per message, once", async () => {
      const s = await make();
      await s.putReply(a, "wa-2", "Theek hai, record ho gaya.");
      await s.putReply(a, "wa-2", "something else");
      expect(await s.getReply(a, "wa-2")).toBe("Theek hai, record ho gaya.");
    });

    it("never shows one shop's proposals, decisions or replies to another", async () => {
      const s = await make();
      await s.putProposal(a, prop());
      await s.appendDecision(a, { at: "2026-12-14T10:00:00.000Z", operation: "propose_udhaar", userId: "owner-a", outcome: "allowed" });
      await s.putReply(a, "wa-2", "x");
      expect(await s.getById(b, "shop-a:m1")).toBeUndefined();
      expect(await s.listPending(b)).toEqual([]);
      expect(await s.listDecisions(b)).toEqual([]);
      expect(await s.getReply(b, "wa-2")).toBeUndefined();
    });
  });
}

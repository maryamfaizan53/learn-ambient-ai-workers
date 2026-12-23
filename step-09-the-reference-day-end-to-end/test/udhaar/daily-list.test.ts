// The end-of-day list (founder's decision, 15 Dec 2026: "list bana lete hain"; 4 of 5 shops asked for it in step 14).
import { describe, expect, it } from "vitest";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createDoor, Refused } from "../../src/dsor/door.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { formatDailyList } from "../../src/udhaar/daily-list.ts";
import { dailyListKey, dailyListRoute, listDayFor, runDailyList } from "../../src/process/daily-list.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };
const staff = { companyId: "shop-a", userId: "staff-a" };
const otherOwner = { companyId: "shop-b", userId: "owner-b" };

function setup() {
  let clock = new Date("2026-12-14T10:00:00Z"); // 3 PM Karachi
  const port = createFakeUdhaarPort();
  const authority = createMemoryAuthority({ "shop-a": { "owner-a": "owner", "staff-a": "staff", "system:dailylist": "system" }, "shop-b": { "owner-b": "owner" } });
  const door = createDoor({ port, authority, now: () => clock });
  const add = async (ctx: typeof owner, id: string, name: string, kind: "udhaar" | "repayment", amount: string, answer: "yes" | "no" | null = "yes") => {
    const p = await door.proposeUdhaar(ctx, { messageId: id, customerName: name, kind, amount });
    if (answer) await door.confirmUdhaar(ctx, { proposalId: p.proposalId, answer });
  };
  return { door, add, setClock: (d: string) => (clock = new Date(d)) };
}

describe("daily list", () => {
  it("lists today's confirmed entries with exact totals, and counts the ones still waiting", async () => {
    const { door, add } = setup();
    await add(owner, "m1", "Customer One", "udhaar", "500");
    await add(owner, "m2", "Customer Two", "udhaar", "250.50");
    await add(owner, "m3", "Customer One", "repayment", "200");
    await add(owner, "m4", "Customer Three", "udhaar", "999", "no"); // refused: never listed
    await add(owner, "m5", "Customer Two", "repayment", "50", null); // still waiting for "sahi hai?"
    const list = await door.dailyList(owner);
    expect(list.entries.map((e) => [e.name, e.kind, e.amount])).toEqual([
      ["Customer One", "udhaar", "500.00"],
      ["Customer Two", "udhaar", "250.50"],
      ["Customer One", "repayment", "200.00"],
    ]);
    expect(list.totals).toEqual({ udhaar: "750.50", repayment: "200.00", currency: "PKR" });
    expect(list.waiting).toBe(1);
    const text = formatDailyList(list);
    expect(text).toContain("Rs 750.50");
    expect(text).toContain("1 entry abhi jawab ka intezar");
  });

  it("lists one Karachi calendar day, midnight to midnight, because it is sent at 12", async () => {
    const { door, add, setClock } = setup();
    setClock("2026-12-14T18:30:00Z"); // 11:30 PM Karachi on the 14th
    await add(owner, "late", "Customer One", "udhaar", "100");
    setClock("2026-12-14T19:30:00Z"); // 12:30 AM Karachi on the 15th
    await add(owner, "next", "Customer One", "udhaar", "300");
    expect((await door.dailyList(owner, { day: "2026-12-14" })).entries.map((e) => e.key)).toEqual(["late"]);
    expect((await door.dailyList(owner, { day: "2026-12-15" })).entries.map((e) => e.key)).toEqual(["next"]);
  });

  it("an empty day says so instead of sending nothing", async () => {
    const { door } = setup();
    expect(formatDailyList(await door.dailyList(owner))).toContain("Aaj koi entry nahi");
  });

  it("never shows another shop's entries", async () => {
    const { door, add } = setup();
    await add(otherOwner, "b1", "Customer B", "udhaar", "700");
    expect((await door.dailyList(owner)).entries).toEqual([]);
  });

  it("owner and staff may both see it (founder: \"owner or staff dono\"); someone outside the shop may not", async () => {
    const { door, add } = setup();
    await add(owner, "m1", "Customer One", "udhaar", "500");
    expect((await door.dailyList(staff)).entries).toHaveLength(1);
    await expect(door.dailyList({ companyId: "shop-a", userId: "owner-b" })).rejects.toBeInstanceOf(Refused);
  });

});

describe("the midnight run", () => {
  it("lists the day that just ended and queues one message per shop and day, however often it runs", async () => {
    const { door, add, setClock } = setup();
    setClock("2026-12-14T15:00:00Z");
    await add(owner, "m1", "Customer One", "udhaar", "500");
    const firedAt = new Date("2026-12-14T19:30:00Z"); // 12:30 AM Karachi on the 15th
    expect(listDayFor(firedAt)).toBe("2026-12-14");
    setClock(firedAt.toISOString());
    const queued = new Map<string, string>();
    const notify = async (_c: unknown, key: string, text: string) => void (queued.has(key) || queued.set(key, text));
    await runDailyList({ door, notify }, { companyId: "shop-a", day: listDayFor(firedAt) });
    await runDailyList({ door, notify }, { companyId: "shop-a", day: listDayFor(firedAt) });
    expect([...queued.keys()]).toEqual([dailyListKey("shop-a", "2026-12-14")]);
    expect(queued.get(dailyListKey("shop-a", "2026-12-14"))).toContain("Rs 500 udhaar liya");
  });
});

describe("the founder-only route to run the list now", () => {
  const token = "t".repeat(40);
  const calls: string[] = [];
  const run = async (shop: string, day: string) => (calls.push(`${shop}@${day}`), { entries: 2 });
  const shops = async () => ["shop-a", "shop-b"];
  const post = (body: unknown, auth = token) =>
    new Request("https://x/admin/daily-list", { method: "POST", headers: { authorization: `Bearer ${auth}` }, body: JSON.stringify(body) });

  it("is off without ADMIN_TOKEN, and refuses a wrong token or bad input", async () => {
    expect((await dailyListRoute(undefined, run, shops, post({ day: "2026-12-14" }))).status).toBe(404);
    expect((await dailyListRoute(token, run, shops, post({ day: "2026-12-14" }, "w".repeat(40)))).status).toBe(401);
    expect((await dailyListRoute(token, run, shops, post({ day: "14-12-2026" }))).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it("runs one shop, or every shop", async () => {
    calls.length = 0;
    expect(await (await dailyListRoute(token, run, shops, post({ day: "2026-12-14", companyId: "shop-a" }))).json()).toEqual({ day: "2026-12-14", queued: { "shop-a": 2 } });
    await dailyListRoute(token, run, shops, post({ day: "2026-12-14" }));
    expect(calls).toEqual(["shop-a@2026-12-14", "shop-a@2026-12-14", "shop-b@2026-12-14"]);
  });
});

// Step 32, money questions: a sure answer from the books or "not recorded", never a nearest guess.
import { describe, expect, it } from "vitest";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { udhaarTools } from "../../src/tools/udhaar.ts";
import { customerBalance } from "../../src/search/customer-balance.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };

describe("customerBalance", () => {
  it("gives the exact balance from the books, or says the name is not recorded", async () => {
    const door = createDoor({ port: createFakeUdhaarPort(), authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }) });
    const t = udhaarTools(door);
    const p = await t.propose_udhaar.run(owner, { messageId: "m1", customerName: "Customer Aye", kind: "udhaar", amount: "3500" });
    await t.confirm_udhaar.run(owner, { proposalId: p.proposalId, answer: "yes" });
    const sure = await customerBalance(door, owner, "customer aye");
    expect(sure.kind).toBe("sure");
    expect(sure.text).toContain("Rs 3,500");
    const none = await customerBalance(door, owner, "Customer Ayesha");
    expect(none).toMatchObject({ kind: "not_recorded" });
    expect(none.text).toContain("darj nahi hai");
  });
});

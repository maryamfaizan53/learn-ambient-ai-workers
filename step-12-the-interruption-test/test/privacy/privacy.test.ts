// Step 31, route (c) (the founder's decision, 15 Dec 2026): fixed formats are removed and known customer
// names are swapped for placeholders before any text reaches the model; placeholders are swapped back
// before anything is saved or shown. A new customer's first mention is NOT masked: her accepted limit.
import { describe, expect, it } from "vitest";
import { createPrivacy, PrivacyUnavailable } from "../../src/privacy/privacy.ts";

const customers = async () => [{ id: "c-1", name: "Customer Aye" }, { id: "c-2", name: "Customer Bee" }, { id: "c-3", name: "Aye" }];

describe("privacy (route c)", () => {
  it("removes phone numbers, CNIC-shaped ids, emails and card numbers for good", async () => {
    const p = createPrivacy(customers);
    const m = await p.mask("call 0300-1234567 or +923001234567, id 42101-1234567-1, a@b.pk, card 4111 1111 1111 1111");
    expect(m).not.toMatch(/0300|1234567|42101|a@b\.pk|4111/);
    expect(m).toContain("[PHONE]"); expect(m).toContain("[ID]"); expect(m).toContain("[EMAIL]"); expect(m).toContain("[CARD]");
  });
  it("swaps known names for placeholders, longest name first, any case, and swaps them back", async () => {
    const p = createPrivacy(customers);
    const m = await p.mask("customer aye ko 500 udhaar, Customer Bee ne 200 diye, aur Aye bhi aya");
    expect(m).not.toMatch(/aye|bee/i);
    const back = await p.restore(m);
    expect(back).toBe("Customer Aye ko 500 udhaar, Customer Bee ne 200 diye, aur Aye bhi aya");
  });
  it("leaves a word that only contains a name alone", async () => {
    const p = createPrivacy(customers);
    expect(await p.mask("Ayesha ko 100")).toBe("Ayesha ko 100");
  });
  it("a new customer's first mention reaches the model unmasked (the accepted limit, tested so it stays visible)", async () => {
    const p = createPrivacy(customers);
    expect(await p.mask("Customer New ko 300")).toBe("Customer New ko 300");
  });
  it("a placeholder the list doesn't know is left as it is", async () => {
    const p = createPrivacy(customers);
    expect(await p.restore("[C:zzzzzz] ko 5")).toBe("[C:zzzzzz] ko 5");
  });
  it("fails closed when the customer list can't be read", async () => {
    const p = createPrivacy(async () => { throw new Error("db down"); });
    await expect(p.mask("Customer Aye ko 500")).rejects.toBeInstanceOf(PrivacyUnavailable);
  });
});

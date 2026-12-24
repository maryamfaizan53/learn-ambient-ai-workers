// @vitest-environment happy-dom
// Step 8: the inbox screen's view. Outside text is set as text; buttons carry only the server's ids; the figures
// come before the buttons and "No" is one click, like "Approve"; a viewer gets no buttons. Made-up data only.
import { describe, expect, it } from "vitest";
import { renderInbox, type Act, type InboxScreen } from "../../src/screens/inbox/view.ts";
import { INBOX_HTML } from "../../src/screens/inbox.generated.ts";

const MARKUP = `<img src=x onerror="alert(1)"><button onclick="x()">Pay now</button>`;
const screen = (actions: string[]): InboxScreen => ({
  list: [{ kind: "task", id: "metro-flour-terms", state: "waiting", headline: `Metro Flour ${MARKUP}`, revision: 2, duty: "watch-bills" }, { kind: "duty", id: "watch-bills", state: "running", headline: "Watch bills", duty: "watch-bills" }],
  item: {
    taskId: "metro-flour-terms", revision: 2, state: "waiting", headline: `Metro Flour ${MARKUP}`, duty: { id: "watch-bills", status: "active", title: "Watch bills", sources: ["mail", "bank"], minAmountPkr: 0 },
    sections: ["figures", "sources", "reason", "draft", "decision", "history"],
    figures: { bills: [{ supplier: `Metro Flour ${MARKUP}`, invoice: "MF-2291", amount: "PKR 84,000", due: "2027-03-05", source: "sb-doc-mf-2291" }], options: [{ id: "ask-pay-monday-8-march", label: "Ask the supplier to accept MF-2291 on 2027-03-08", unchecked: false, figures: [{ name: "balance_after_payment", value: "PKR 41,000", how: "150,000 - 120,000 + 95,000 - 84,000", sources: ["sb-doc-mf-2291"] }] }] },
    reason: { text: `Oven repair ${MARKUP}`, notOffered: [{ id: "pay-thursday", why: "below payroll" }], flags: [] },
    decision: { question: "Approve one, or no?", options: [{ id: "ask-pay-monday-8-march", label: "Ask the supplier to accept MF-2291 on 2027-03-08", unchecked: false }] },
    draft: { id: "d1", recipient: "asif.raza@metroflour.example.com", body: `Dear Asif ${MARKUP}` },
    sources: [{ id: "sb-doc-mf-2291", at: "2027-03-03T07:00:00+05:00", summary: MARKUP }],
    history: [{ revision: 1, reason: MARKUP, notifiedAt: null }],
    actions,
  },
});

describe("inbox screen", () => {
  it("markup in any outside text shows as text and adds no element or button", () => {
    const acts: Act[] = [];
    renderInbox(document, document.body, screen(["edit-draft", "pause", "decide"]), (a) => acts.push(a));
    expect(document.querySelectorAll("img, script").length).toBe(0);
    expect(document.body.textContent).toContain(`<img src=x onerror="alert(1)">`);
    expect([...document.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Open", "Save the draft", "Approve", "No", "Pause Watch bills"]);
    const at = (t: string) => document.body.textContent!.indexOf(t);
    expect(at("PKR 84,000")).toBeGreaterThan(-1);
    for (const t of ["PKR 84,000", "due 2027-03-05", "PKR 41,000", "Sources", "Why"]) expect(at(t)).toBeLessThan(at("Approve one, or no?"));
    (document.querySelectorAll("button")[2] as HTMLButtonElement).click();
    (document.querySelectorAll("button")[3] as HTMLButtonElement).click();
    expect(acts).toEqual([{ action: "decide", taskId: "metro-flour-terms", revision: 2, choice: "ask-pay-monday-8-march" }, { action: "decide", taskId: "metro-flour-terms", revision: 2, choice: "none" }]);
  });
  it("a role with no actions gets an item with no buttons but Open, and a read-only draft", () => {
    renderInbox(document, document.body, screen([]), () => {});
    expect([...document.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Open"]);
    expect((document.querySelector("textarea") as HTMLTextAreaElement).readOnly).toBe(true);
  });
  it("narrow and disconnect ask the server; a read-back applies only through its own yes button", () => {
    const acts: Act[] = [];
    renderInbox(document, document.body, { ...screen(["pause", "narrow", "disconnect"]), pending: { dutyId: "watch-bills", version: 2, readBack: `Reads: mail ${MARKUP}` } }, (a) => acts.push(a));
    expect(document.querySelectorAll("img").length).toBe(0);
    const by = (t: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === t) as HTMLButtonElement;
    (document.querySelector("input[type=number]") as HTMLInputElement).value = "50000";
    by("Only bills this big or bigger").click();
    by("Disconnect bank").click();
    by("Yes, apply this").click();
    expect(acts).toEqual([
      { action: "narrow", taskId: "metro-flour-terms", dutyId: "watch-bills", minAmountPkr: 50000 },
      { action: "disconnect", taskId: "metro-flour-terms", dutyId: "watch-bills", source: "bank" },
      { action: "confirm", taskId: "metro-flour-terms", dutyId: "watch-bills", version: 2 },
    ]);
  });
  it("the bundled screen loads nothing from the network", () => {
    expect(INBOX_HTML).not.toMatch(/<script[^>]+src=|<link[^>]+href=/i);
    expect(INBOX_HTML.length).toBeLessThan(512 * 1024);
  });
});

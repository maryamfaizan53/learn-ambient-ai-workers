// @vitest-environment happy-dom
// Step 38: the dashboard screen's view. Made-up data only.
import { describe, expect, it } from "vitest";
import { renderDashboard } from "../../src/screens/dashboard/view.ts";
import type { Dashboard } from "../../src/dashboard/parts.ts";

const data: Dashboard = {
  asOf: "2026-12-14T10:00:00.000Z", currency: "PKR",
  parts: [
    { part: "today_total", day: "2026-12-14", udhaar: "300.00", repayment: "0.00", entries: 1 },
    { part: "who_owes", rows: [{ name: "<img src=x onerror=alert(1)>", balance: "300.00" }], total: "300.00", more: 0 },
    { part: "waiting", notAllowed: true },
    { part: "trend_7d", days: [{ day: "2026-12-13", udhaar: "100.00", repayment: "50.00" }, { day: "2026-12-14", udhaar: "200.00", repayment: "0.00" }] },
  ],
};

describe("dashboard screen", () => {
  it("draws each part; a name with HTML in it shows as text, never as markup", () => {
    const root = document.createElement("main");
    renderDashboard(document, root, data);
    expect(root.querySelectorAll("section")).toHaveLength(4);
    expect(root.querySelector("img")).toBeNull();
    expect(root.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(root.textContent).toContain("Yeh hissa aap ke role ke liye nahi.");
  });
  it("trend bars are scaled from exact amounts (largest = 100%)", () => {
    const root = document.createElement("main");
    renderDashboard(document, root, data);
    const widths = [...root.querySelectorAll(".bar")].map((b) => (b as HTMLElement).getAttribute("style"));
    expect(widths).toEqual(["width:50%", "width:25%", "width:100%", "width:0%"]);
  });
  it("it never posts: no button without waiting entries; with them, one labelled link to the review screen", () => {
    const root = document.createElement("main");
    renderDashboard(document, root, data, () => {});
    expect(root.querySelector("button")).toBeNull(); // waiting is "not allowed" here
    const opened: string[] = [];
    const withWaiting: Dashboard = { ...data, parts: [{ part: "waiting", rows: [{ proposalId: "shop-a:a1", question: "Customer Aye ne Rs 300 ka udhaar liya. sahi hai?" }], more: 0 }] };
    renderDashboard(document, root, withWaiting, () => opened.push("review"));
    const b = root.querySelector("button") as HTMLButtonElement;
    expect(b.getAttribute("aria-label")).toBe("Udhaar review screen kholen");
    b.click();
    expect(opened).toEqual(["review"]);
  });
});

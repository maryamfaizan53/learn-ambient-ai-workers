// Step 8: what an inbox item shows, in what order, to whom, and what WhatsApp may carry. MY DESIGN CALL (NOTES.md,
// Decisions, option B, 23 Dec 2026): the whole calculation, its sources and the reason first, and only then Approve or
// No, so nobody approves without seeing the figures. No is one click, the same as Approve. WhatsApp says only that a
// decision is waiting, with no amount or supplier. The accountant sees the financial details; a read-only person sees
// only what was approved. The private appointment is the owner's alone, and never on WhatsApp.
// My call doesn't place the draft, so it sits before the buttons: she reads what would be sent before she approves it.
export type InboxRole = "owner" | "accountant" | "viewer";
export type Section = "approved" | "figures" | "sources" | "reason" | "draft" | "decision" | "history";

export type RoleView = {
  /** Every item, or only the ones the owner has approved (in their newest revision). */
  items: "all" | "approved";
  sections: Section[]; // the sections this role sees; the item's order decides where each one stands
  privateCalendar: "shown" | "busy-only" | "hidden";
  actions: ("edit-draft" | "pause" | "narrow" | "disconnect" | "decide")[];
};

export type ItemViewRules = {
  status: "pending-design-call" | "decided";
  order: Section[];
  roles: Record<InboxRole, RoleView>;
};

export const ITEM_VIEW: ItemViewRules = {
  status: "decided",
  order: ["approved", "figures", "sources", "reason", "draft", "decision", "history"],
  roles: {
    owner: { items: "all", sections: ["figures", "sources", "reason", "draft", "decision", "history"], privateCalendar: "shown", actions: ["edit-draft", "pause", "narrow", "disconnect", "decide"] },
    accountant: { items: "all", sections: ["figures", "sources", "reason", "history"], privateCalendar: "hidden", actions: [] },
    viewer: { items: "approved", sections: ["approved"], privateCalendar: "hidden", actions: [] },
  },
};

/** The sections a role sees, in the item's order. A role's list can only narrow the order, never add to it. */
export const sectionsFor = (rules: ItemViewRules, role: InboxRole): Section[] => rules.order.filter((s) => rules.roles[role].sections.includes(s));

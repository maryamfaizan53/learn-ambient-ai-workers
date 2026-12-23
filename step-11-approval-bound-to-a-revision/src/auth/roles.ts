// The role contract: ONE table of which role may do what. The door, the API, the MCP server, the
// WhatsApp channel and every Workflow start read this table; anything not listed is denied.
// Founder's choice (13 Dec 2026, step 20, changed from "a" to "b"): staff may SEE balances (who owes what);
// everything else, including seeing and answering waiting entries, stays with the owner.
export type Role = "owner" | "staff" | "system"; // system: a scheduled process acting for the shop

export const ROLE_CONTRACT = {
  propose_udhaar: ["owner"],
  confirm_udhaar: ["owner"],
  udhaar_balances: ["owner", "staff", "system"],
  udhaar_pending: ["owner"],
  // The end-of-day list (founder, 15 Dec 2026: "list bana lete hain"; "owner or staff dono"). System builds it at midnight.
  daily_list: ["owner", "staff", "system"],
  read_audit: ["owner"], // step 33: the audit log and access reviews are for the company's owner only
  udhaar_history: ["owner"],
  // Step 33 (founder, 16 Dec 2026: "script abhi bana lo taake gap khatam hojai"): the shop's books as a CSV.
  // The owner downloads it; "system" is the one named identity system:export, used only by the founder's
  // admin route (ADMIN_TOKEN) to answer a shop's written request. Every export is audited as "export".
  export_books: ["owner", "system"],
  start_close: ["owner", "system"],
  approve_close: ["owner"],
  get_job_status: ["owner"],
  link_whatsapp: ["owner"],
  import_opening_balances: ["owner"],
  // Step 39 (founder's "10.a"): the shop's own skill (udhaar limit and rules). The owner writes and approves it.
  set_shop_rules: ["owner"],
  approve_shop_rules: ["owner"],
  // Read-only view of the approved rules. Owner only: the founder's choice, 18 Dec 2026 ("just owner").
  show_shop_rules: ["owner"],
  // Step 39 (founder's "11.a"): who may connect the Claude/ChatGPT connector is the owner's choice.
  set_connect_rules: ["owner"],
  connect_quickbooks: ["owner"], // step 45: connect the shop's QuickBooks and switch the adapter (needs the founder's yes on this row)
  send_feedback: ["owner", "staff"], // step 26: feedback intake // step 26: a pilot shop's existing records, through the door
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof ROLE_CONTRACT;

export function may(role: Role | undefined, action: Action): boolean {
  if (!role) return false;
  return (ROLE_CONTRACT[action] as readonly Role[]).includes(role);
}

// Slice 2 tools, each defined ONCE: name, description for the model, input schema, annotation, role, code.
// The Pi worker (WhatsApp face) and the MCP server (Claude face, step 21) both use these definitions.
// Tools call the door only, never the database. Inputs never carry a company: it comes from the sign-in.
import { z } from "zod";
import { AMOUNT_PATTERN } from "../money.ts";
import type { Door } from "../dsor/door.ts";
import type { TenantContext } from "../dsor/types.ts";

const proposeInput = z.strictObject({
  messageId: z.string().min(1).describe("The id of the owner's message this entry comes from"),
  customerName: z.string().min(1).max(80).describe("The customer's name as the owner wrote it"),
  kind: z.enum(["udhaar", "repayment"]).describe("udhaar: the customer took goods on credit. repayment: the customer paid money back"),
  amount: z.string().regex(AMOUNT_PATTERN).describe("Rupees as digits, e.g. 500 or 500.50"),
});
const confirmInput = z.strictObject({
  proposalId: z.string().min(1),
  answer: z.enum(["yes", "no", "new_customer"]).describe("The owner's answer to 'sahi hai?'. new_customer only when the owner says it is a different person"),
});
const balancesInput = z.strictObject({});

export function udhaarTools(door: Door) {
  return {
    propose_udhaar: {
      name: "propose_udhaar",
      description: "Prepare one udhaar or repayment entry from the owner's message and return the 'sahi hai?' question to ask. Posts nothing.",
      input: proposeInput,
      annotations: { readOnlyHint: true },
      role: "owner",
      run: async (ctx: TenantContext, input: unknown) => door.proposeUdhaar(ctx, proposeInput.parse(input)),
    },
    confirm_udhaar: {
      name: "confirm_udhaar",
      description: "Apply the owner's answer to a prepared entry. Posts it once on yes; nothing on no.",
      input: confirmInput,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
      role: "owner",
      run: async (ctx: TenantContext, input: unknown) => door.confirmUdhaar(ctx, confirmInput.parse(input)),
    },
    udhaar_balances: {
      name: "udhaar_balances",
      description: "Who owes how much (kis ka kitna baaki hai), as of now, with the entries behind each number.",
      input: balancesInput,
      annotations: { readOnlyHint: true },
      role: "owner",
      run: async (ctx: TenantContext, input: unknown) => (balancesInput.parse(input), door.balances(ctx)),
    },
  } as const;
}

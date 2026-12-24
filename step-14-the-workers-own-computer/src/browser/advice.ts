// Step 13: a remittance advice, as code writes it. Pure: the fields, the exact file, and how the portal's own list is read
// back. The reference is made from the task and its revision, so the worker can find its own advice again on the portal
// after a crash, and never mistakes another person's for it.
import { z } from "zod";
import { canonical, sha256 } from "../policy/hash.ts";
import type { View } from "./driver.ts";

export const ADVICE = "submit-remittance-advice";
type Facts = { account: string; invoice: string; amount_pkr: number; paid_on: string; reference: string };
export const AdviceParams = z.strictObject({
  portal: z.string(), account: z.string(), invoice: z.string(), amount_pkr: z.number().int().positive(), paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().regex(/^LD-[0-9a-f]{12}$/), file_name: z.string(), file_text: z.string().max(2000),
});
export type AdviceParams = z.infer<typeof AdviceParams>;

export const fileText = (f: Facts) => `Remittance advice\nCustomer account: ${f.account}\nInvoice: ${f.invoice}\nAmount paid: PKR ${f.amount_pkr.toLocaleString("en-US")}\nPaid on: ${f.paid_on}\nReference: ${f.reference}`;
export async function adviceFor(o: { orgId: string; task: string; revision: number; portal: string; account: string; invoice: string; amount_pkr: number; paid_on: string }): Promise<AdviceParams> {
  const reference = `LD-${(await sha256(canonical([o.orgId, o.task, o.revision, o.invoice]))).slice(0, 12)}`;
  const f = { account: o.account, invoice: o.invoice, amount_pkr: o.amount_pkr, paid_on: o.paid_on, reference };
  return { portal: o.portal, ...f, file_name: `remittance-${o.invoice}-${o.paid_on}.txt`, file_text: fileText(f) };
}

export type Listed = { id: string; invoice: string; amount: number; paid_on: string; reference: string; file_name: string; fingerprint: string };
const HEAD = ["Advice", "Invoice", "Amount (PKR)", "Paid on", "Reference", "File", "Fingerprint"];
export const FORM = { id: "advice", fields: ["invoice", "amount", "paid_on", "reference", "file_name", "file_text"] };
/** The portal's own list of advices, or undefined when the page isn't the one this code knows. */
export function listedOn(v: View): Listed[] | undefined {
  const t = v.tables.find((x) => x.head.join("|") === HEAD.join("|"));
  const f = v.forms.find((x) => x.id === FORM.id);
  if (!t || !f || f.fields.join("|") !== FORM.fields.join("|") || t.rows.some((r) => r.length !== HEAD.length)) return undefined;
  return t.rows.map(([id, invoice, amount, paid_on, reference, file_name, fingerprint]) => ({ id, invoice, amount: Number(amount.replace(/,/g, "")), paid_on, reference, file_name, fingerprint }));
}
/** What the portal says it holds, in the shape of what was approved. The policy compares the two, byte for byte. */
export async function asParams(portal: string, account: string, x: Listed): Promise<Record<string, unknown>> {
  const f = { account, invoice: x.invoice, amount_pkr: x.amount, paid_on: x.paid_on, reference: x.reference };
  const text = fileText(f);
  return { portal, ...f, file_name: x.file_name, file_text: (await sha256(text)) === x.fingerprint ? text : `another file (${x.fingerprint})` };
}

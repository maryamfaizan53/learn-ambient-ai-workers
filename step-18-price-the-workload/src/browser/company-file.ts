// Step 13: one browser file per company: the hosts its sessions may reach, where its sign-in is kept, and what may be read
// and submitted. Validated when the Worker loads. A company with no file, or an empty list, has a browser that reaches
// no host at all.
import { z } from "zod";
import { SUNRISE } from "./companies/sunrise-bakery.ts";
import { CRESCENT } from "./companies/crescent-sweets.ts";

/** An exact host name. No wildcard, no scheme, no port: the session's guardrail compares whole names. */
const Host = z.string().max(253).regex(/^(?=.*[a-z])[a-z0-9-]+(\.[a-z0-9-]+)+$/, "an exact host name in small letters");
const Path = z.string().regex(/^\/[a-z0-9/_-]*$/);
export const Portal = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{3,40}$/),
  /** The supplier as the books name it. */
  supplier: z.string().min(2),
  host: Host,
  /** Where the supplier writes from. Its "statement posted" email starts a visit, at most once a day. */
  mailDomain: Host,
  /** The customer number every signed-in page must show: another number is another company's account. */
  account: z.string().min(3),
  /** The vault's service name for the sign-in. The value is never in this file. */
  signIn: z.templateLiteral(["portal-", z.string().regex(/^[a-z0-9-]+$/)]),
  paths: z.strictObject({ signIn: Path, statement: Path, invoices: Path, remittance: Path }),
  reads: z.array(z.enum(["statement", "open-invoices", "invoice-file"])),
  submits: z.array(z.enum(["remittance-advice"])),
});
export type Portal = z.infer<typeof Portal>;
export const CompanyBrowser = z
  .strictObject({ orgId: z.string().regex(/^[a-z0-9-]{3,64}$/), allowedDomains: z.array(Host).max(50).default([]), portals: z.array(Portal).default([]) })
  .refine((c) => c.portals.every((p) => c.allowedDomains.includes(p.host)), { message: "every portal's host must be on the list of allowed hosts" })
  .refine((c) => new Set(c.portals.map((p) => p.id)).size === c.portals.length, { message: "two portals have the same name" });
export type CompanyBrowser = z.infer<typeof CompanyBrowser>;

const FILES = new Map([SUNRISE, CRESCENT].map((f) => { const c = CompanyBrowser.parse(f); return [c.orgId, c] as const; }));
/** The company's file, or one that allows nothing. */
export const browserFileOf = (orgId: string): CompanyBrowser => FILES.get(orgId) ?? { orgId, allowedDomains: [], portals: [] };

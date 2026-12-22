// What the sandbox sources hold, read for one tenant at one simulated time.
import type { Tenant } from "../../src/contracts/fixtures.ts";
import bundle from "./bundle.generated.json" with { type: "json" };

export type SourceKind = "message" | "bank_row" | "calendar_change" | "document_change";
export type SourceItem = {
  tenant: Tenant;
  scenario: string;
  kind: SourceKind;
  at: string;
  source_id: string;
  summary: string;
  content: string;
  [field: string]: unknown;
};

const ALL = (bundle as { items: SourceItem[] }).items;

/** Items of one kind that belong to the tenant and had arrived by the simulated time, in arrival order. */
export function arrived(tenant: Tenant, kind: SourceKind, asOf: string): Omit<SourceItem, "tenant" | "scenario">[] {
  const limit = Date.parse(asOf);
  return ALL.filter((i) => i.tenant === tenant && i.kind === kind && Date.parse(i.at) <= limit)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .map(({ tenant: _t, scenario: _s, ...item }) => item);
}

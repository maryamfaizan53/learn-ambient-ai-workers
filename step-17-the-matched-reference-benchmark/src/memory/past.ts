// Step 9: the earlier cases a correction is replayed on: every option the worker offered this company before (its own
// record), with the bills they were about, read again from this company's own sources.
import { booksFrom, type SourceRow } from "../money/ledger.ts";
import type { Option } from "../money/index.ts";
import type { Records } from "../records/index.ts";
import type { SourcesClient, SourceTool } from "../sources/client.ts";
import type { MemoryDeps } from "./corrections.ts";

const TOOLS: SourceTool[] = ["bank_transactions", "documents_read"];
export function pastFrom(records: Records, sourcesOf: (orgId: string) => SourcesClient, now: () => string): MemoryDeps["past"] {
  return async (orgId) => {
    const s = sourcesOf(orgId);
    const rows = (await Promise.all(TOOLS.map((t) => s.call(t, { as_of: now() })))).flat() as SourceRow[];
    const cases = (await records.history(orgId)).map((h) => ({ taskId: h.taskId, revision: h.revision, options: h.options as (Option & { draft?: string })[] }));
    return { cases, bills: booksFrom(rows, now()).bills };
  };
}

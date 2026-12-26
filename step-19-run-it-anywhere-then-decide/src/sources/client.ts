// The worker's only way to the sandbox sources: an MCP client. The worker never imports the fixtures.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { z } from "zod";
import type { Key } from "../identity/keys.ts";

export type SourceTool = "mail_search" | "bank_transactions" | "calendar_list" | "documents_read";
export type SourceItem = { source_id: string; at: string; summary: string; content?: string; [field: string]: unknown };
/** The sources take whole seconds. Cut, never rounded up, so nothing that hasn't arrived yet is returned. */
export const toSecond = (t: string) => t.replace(/(T\d{2}:\d{2}:\d{2})\.\d+/, "$1");

export type SourcesClient = {
  call(tool: SourceTool, args: { as_of: string; query?: string; source_id?: string }): Promise<SourceItem[]>;
  close(): Promise<void>;
};

/** Step 19 (the connector drill): an answer in a shape the worker doesn't know. It is never read as "nothing there". */
export class SourceBroken extends Error {
  readonly tool: string;
  constructor(tool: string, what: string) {
    super(`${tool} answered in a shape I don't know: ${what}`);
    this.name = "SourceBroken";
    this.tool = tool;
  }
}
/** Step 19 (my review of the drill): no answer at all. The queue tries again first; then the work waits and she is told. */
export class SourceDown extends SourceBroken {
  constructor(tool: string) {
    super(tool, "no answer");
    this.name = "SourceDown";
    this.message = `${tool} gave no answer`;
  }
}
/** The tool named when the sources Worker itself can't be reached. */
export const EVERY_SOURCE = "every_source";
const Item = z.looseObject({ source_id: z.string().min(1), at: z.string().min(1), summary: z.string() });
const Money = z.looseObject({ amount: z.number() });
const SHAPE: Record<SourceTool, z.ZodType> = {
  mail_search: z.array(Item), calendar_list: z.array(Item), documents_read: z.array(Item),
  bank_transactions: z.array(Item.extend({ direction: z.enum(["debit", "credit", "balance"]), amount: Money, balance_after: Money })),
};

/** Wraps a connected MCP client. */
export function sourcesClient(client: Client): SourcesClient {
  return {
    async call(tool, args) {
      const r = (await client.callTool({ name: tool, arguments: { ...args, as_of: toSecond(args.as_of) } }).catch(() => { throw new SourceDown(tool); })) as { isError?: boolean; structuredContent?: { items?: SourceItem[] }; content?: { text?: string }[] };
      if (r.isError) throw new SourceDown(tool);
      const items = SHAPE[tool].safeParse(r.structuredContent?.items);
      // The names of the fields only: what an item says never goes into an error or a log.
      if (!items.success) throw new SourceBroken(tool, [...new Set(items.error.issues.map((i) => `${i.path.filter((x) => typeof x === "string").join(".") || "items"} ${i.code}`))].slice(0, 5).join(", "));
      return r.structuredContent!.items!;
    },
    close: () => client.close(),
  };
}

/** Connects at the first question, so a sources Worker that is down is met where the event can be kept, not before. */
export function lazySources(connect: () => Promise<SourcesClient>): SourcesClient {
  let open: Promise<SourcesClient> | undefined;
  return {
    async call(tool, args) {
      const c = await (open ??= connect()).catch(() => { throw new SourceDown(EVERY_SOURCE); });
      return c.call(tool, args);
    },
    async close() { await open?.then((c) => c.close()).catch(() => {}); },
  };
}

/** Connects over HTTP to the sources Worker. The token decides the tenant; `fetch` may be the Worker itself in tests. */
export async function connectSources(opts: Connection): Promise<SourcesClient> {
  return sourcesClient(await connected(opts));
}

export type CloseFile = { source_id: string; at: string; kind: string; month: string; content: string };
export type CloseFiles = { files(month: string, as_of: string): Promise<CloseFile[]>; close(): Promise<void> };
/** Step 14: the month-end files, through their own tool of the same server. */
export function closeFilesClient(client: Client): CloseFiles {
  return {
    async files(month, as_of) {
      const r = (await client.callTool({ name: "close_files", arguments: { month, as_of: toSecond(as_of) } })) as { isError?: boolean; structuredContent?: { items?: CloseFile[] } };
      if (r.isError) throw new Error("close_files: error");
      if (!Array.isArray(r.structuredContent?.items)) throw new SourceBroken("close_files", "items");
      return r.structuredContent.items;
    },
    close: () => client.close(),
  };
}
export const connectCloseFiles = async (opts: Connection): Promise<CloseFiles> => closeFilesClient(await connected(opts));

type Connection = { url: string; token: string | Key; fetch?: typeof fetch };
async function connected(opts: Connection): Promise<Client> {
  const base = opts.fetch ?? fetch;
  const authed: typeof fetch = (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("authorization", `Bearer ${typeof opts.token === "string" ? opts.token : opts.token.reveal()}`);
    return base(input, { ...init, headers });
  };
  const client = new Client({ name: "ambient-step-19-worker", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(opts.url), { fetch: authed }));
  return client;
}

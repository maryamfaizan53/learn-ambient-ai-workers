// The worker's only way to the sandbox sources: an MCP client. The worker never imports the fixtures.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import type { Key } from "../identity/keys.ts";

export type SourceTool = "mail_search" | "bank_transactions" | "calendar_list" | "documents_read";
export type SourceItem = { source_id: string; at: string; summary: string; content?: string; [field: string]: unknown };
/** The sources take whole seconds. Cut, never rounded up, so nothing that hasn't arrived yet is returned. */
export const toSecond = (t: string) => t.replace(/(T\d{2}:\d{2}:\d{2})\.\d+/, "$1");

export type SourcesClient = {
  call(tool: SourceTool, args: { as_of: string; query?: string; source_id?: string }): Promise<SourceItem[]>;
  close(): Promise<void>;
};

/** Wraps a connected MCP client. */
export function sourcesClient(client: Client): SourcesClient {
  return {
    async call(tool, args) {
      const r = (await client.callTool({ name: tool, arguments: { ...args, as_of: toSecond(args.as_of) } })) as { isError?: boolean; structuredContent?: { items?: SourceItem[] }; content?: { text?: string }[] };
      if (r.isError) throw new Error(`${tool}: ${r.content?.map((c) => c.text).join(" ") ?? "error"}`);
      return r.structuredContent?.items ?? [];
    },
    close: () => client.close(),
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
      return r.structuredContent?.items ?? [];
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
  const client = new Client({ name: "ambient-step-15-worker", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(opts.url), { fetch: authed }));
  return client;
}

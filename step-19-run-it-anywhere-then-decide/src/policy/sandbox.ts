// Step 11: the client of the sandbox's two actions, opened with the company's own actions key. Only authorize.ts calls
// `perform` (scripts/check-architecture.sh). A refusal means nothing happened; anything thrown means we don't know.
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { z } from "zod";
import type { Key } from "../identity/keys.ts";
import { toSecond } from "../sources/client.ts";
import type { ActionName } from "./actions.ts";

export const Receipt = z.object({ receipt_id: z.string().min(1), tenant: z.string(), action_key: z.string(), action: z.string(), params: z.record(z.string(), z.unknown()), done_at: z.string() });
export type Receipt = z.infer<typeof Receipt>;
export type ActionsClient = {
  perform(action: ActionName, a: { action_key: string; as_of: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }>;
  /** What the sandbox says happened for a key; undefined when nothing did. */
  receipt(actionKey: string): Promise<Receipt | undefined>;
  close(): Promise<void>;
};

/** The sandbox's own actions. The remittance advice isn't one: it goes through the browser (wire.ts). */
const TOOL: Partial<Record<ActionName, string>> = { "send-supplier-reply": "sandbox_send_reply", "change-payment-run": "sandbox_change_run" };
const toolFor = (a: ActionName) => { const t = TOOL[a]; if (!t) throw new Error("not a sandbox action"); return t; };
const Answer = z.object({ receipt: Receipt.nullable(), refused: z.string().optional() });

export function actionsClient(client: Client): ActionsClient {
  const call = async (name: string, args: Record<string, unknown>) => {
    const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; structuredContent?: unknown };
    if (r.isError) throw new Error(`${name}: an error with no answer`);
    return Answer.parse(r.structuredContent);
  };
  return {
    async perform(action, a) {
      const r = await call(toolFor(action), { ...a, as_of: toSecond(a.as_of) });
      if (r.receipt) return { receipt: r.receipt };
      if (r.refused) return { refused: r.refused };
      throw new Error("neither a receipt nor a refusal");
    },
    receipt: async (action_key) => (await call("sandbox_receipt", { action_key })).receipt ?? undefined,
    close: () => client.close(),
  };
}

export async function connectActions(opts: { url: string; token: Key; fetch?: typeof fetch }): Promise<ActionsClient> {
  const base = opts.fetch ?? fetch;
  const client = new Client({ name: "ambient-step-19-worker", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(opts.url), {
    fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("authorization", `Bearer ${opts.token.reveal()}`);
      return base(input, { ...init, headers });
    },
  }));
  return actionsClient(client);
}

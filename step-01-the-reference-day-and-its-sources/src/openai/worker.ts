// The first worker on the OpenAI Agents SDK (step 16, foundation B). Same tool, same rules as the Pi version.
// The SDK keeps the run in memory: there is no store to resume from after a crash (see the kill test).
import { Agent, Runner, setTracingDisabled, tool, type Model } from "../models/openai-agents.ts";
import { countEntriesToday, type Entry } from "../count-entries-today.ts";
import { INSTRUCTIONS } from "../pi/worker.ts";

setTracingDisabled(true); // no traces leave the machine

export function openAgentsWorker(opts: {
  model: Model | string;
  companyId: string;
  readEntries: () => Promise<readonly Entry[]>;
  now?: () => Date;
}) {
  const now = opts.now ?? (() => new Date());
  const countTool = tool({
    name: "count_entries_today",
    description: "Counts the entries this shop recorded in today's business day (4 AM to 4 AM Karachi). Takes no input.",
    // No input. A plain schema without `required`: Groq rejects `required: []` beside empty properties
    // (live run, 12 Dec 2026: "'required' present but 'properties' is missing").
    parameters: { type: "object", properties: {}, additionalProperties: false } as any,
    strict: false,
    execute: async () => String(countEntriesToday(await opts.readEntries(), opts.companyId, now())),
  });
  const agent = new Agent({ name: "ledger-desk", instructions: INSTRUCTIONS, model: opts.model, tools: [countTool] });
  const runner = new Runner();
  let last: unknown = null;
  return {
    lastUsage: () => last,
    async ask(question: string, signal?: AbortSignal): Promise<string> {
      const result = await runner.run(agent, question, { maxTurns: 3, signal });
      const u = result.state.usage;
      last = { requests: u.requests, input: u.inputTokens, output: u.outputTokens, total: u.totalTokens };
      return String(result.finalOutput ?? "").trim();
    },
  };
}

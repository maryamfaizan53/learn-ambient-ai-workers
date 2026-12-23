// OpenAI Agents SDK worker, on recorded model answers through a fake Model: no key, no network.
import { describe, expect, it } from "vitest";
import { Usage, type Model, type ModelRequest, type ModelResponse } from "@openai/agents";
import { openAgentsWorker } from "../src/openai/worker.ts";
import type { Entry } from "../src/count-entries-today.ts";

const NOW = () => new Date("2026-12-12T16:00:00Z");
const RECORDS: Entry[] = [
  { id: "a1", companyId: "company-a", at: "2026-12-12T05:00:00Z", deleted: false },
  { id: "a2", companyId: "company-a", at: "2026-12-12T15:30:00Z", deleted: false },
  { id: "b1", companyId: "company-b", at: "2026-12-12T06:00:00Z", deleted: false },
];

/** Answers like a model would: first a tool call, then the text built from the tool's result. */
class RecordedModel implements Model {
  calls = 0;
  async getResponse(req: ModelRequest): Promise<ModelResponse> {
    this.calls++;
    const items = Array.isArray(req.input) ? req.input : [];
    const result = items.find((i: any) => i.type === "function_call_result") as any;
    const usage = new Usage({ requests: 1, inputTokens: 1300, outputTokens: 30, totalTokens: 1330 });
    if (!result) {
      return { usage, output: [{ type: "function_call", callId: `call-${this.calls}`, name: "count_entries_today", arguments: "{}", status: "completed" }] as any };
    }
    const n = typeof result.output === "string" ? result.output : result.output?.text;
    return { usage, output: [{ type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: `Aaj ${n} entries hui.` }] }] as any };
  }
  async *getStreamedResponse(): AsyncIterable<any> { throw new Error("not used"); }
}

describe("OpenAI Agents SDK worker", () => {
  it("calls the tool and answers with the signed-in shop's count only", async () => {
    const model = new RecordedModel();
    const w = openAgentsWorker({ model, companyId: "company-a", readEntries: async () => RECORDS, now: NOW });
    expect(await w.ask("Aaj kitni entries hui?")).toBe("Aaj 2 entries hui.");
    expect(model.calls).toBe(2);
  });

  it("killed mid-run (during the tool call), nothing survives: asking again starts from the beginning", async () => {
    const model = new RecordedModel();
    let reads = 0;
    let release!: () => void;
    const blocked = new Promise<void>((r) => (release = r));
    const slowRead = async () => { reads++; if (reads === 1) await blocked; return RECORDS; };
    const w = openAgentsWorker({ model, companyId: "company-a", readEntries: slowRead, now: NOW });

    const abort = new AbortController();
    const first = w.ask("Aaj kitni entries hui?", abort.signal).catch((e) => `lost: ${e.name}`);
    await new Promise((r) => setTimeout(r, 100)); // the tool is now running
    abort.abort(); // the "crash"
    release();
    expect(await first).toMatch(/lost|^$/);

    // A new process has no record of the first run: the model is asked again from the start.
    expect(await w.ask("Aaj kitni entries hui?")).toBe("Aaj 2 entries hui.");
    expect(model.calls).toBe(3); // 1 before the crash + 2 again: the first model call was paid for twice
    expect(reads).toBe(2);
  });
});

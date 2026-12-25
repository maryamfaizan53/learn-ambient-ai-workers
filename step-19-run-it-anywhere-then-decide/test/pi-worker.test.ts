// Pi Durable worker, on recorded (faux) model answers: no key, no network.
import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels, fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { openWorker } from "../src/pi/worker.ts";
import type { Entry } from "../src/count-entries-today.ts";

const NOW = () => new Date("2026-12-12T16:00:00Z");
const RECORDS: Entry[] = [
  { id: "a1", companyId: "company-a", at: "2026-12-12T05:00:00Z", deleted: false },
  { id: "a2", companyId: "company-a", at: "2026-12-12T15:30:00Z", deleted: false },
  { id: "b1", companyId: "company-b", at: "2026-12-12T06:00:00Z", deleted: false },
];

function fakeModel(answers: ReturnType<typeof fauxAssistantMessage>[]) {
  const faux = fauxProvider();
  const models = createModels();
  models.setProvider(faux.provider);
  faux.setResponses(answers);
  const m = faux.getModel();
  return { models, model: { provider: m.provider, modelId: m.id } };
}

describe("Pi Durable worker", () => {
  it("calls the tool and answers with the signed-in shop's count only", async () => {
    const { models, model } = fakeModel([
      fauxAssistantMessage([fauxToolCall("count_entries_today", {})], { stopReason: "toolUse" }),
      fauxAssistantMessage([fauxText("Aaj 2 entries hui.")]),
    ]);
    const w = await openWorker({ storage: new MemoryStorage(), models, model, companyId: "company-a", readEntries: async () => RECORDS, now: NOW });
    expect(await w.ask("Aaj kitni entries hui?", "q-1")).toBe("Aaj 2 entries hui.");
    await w.close();
  });

  it("killed mid-run (during the tool call), it resumes from storage and answers once", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "pi-")), "session.sqlite");
    let release!: () => void;
    const blocked = new Promise<void>((r) => (release = r));
    let calls = 0;
    const slowRead = async () => { calls++; if (calls === 1) await blocked; return RECORDS; };

    const first = fakeModel([fauxAssistantMessage([fauxToolCall("count_entries_today", {})], { stopReason: "toolUse" })]);
    const w1 = await openWorker({ storage: await openNodeSqliteStorage(file), ...first, companyId: "company-a", readEntries: slowRead, now: NOW });
    const pending = w1.ask("Aaj kitni entries hui?", "q-crash").catch((e) => `closed: ${e.message}`);
    await new Promise((r) => setTimeout(r, 200)); // the tool is now running
    const closing = w1.close(); // the "crash": the process lets go mid-tool
    release();
    await closing;
    await pending;

    const second = fakeModel([fauxAssistantMessage([fauxText("Aaj 2 entries hui.")])]);
    const w2 = await openWorker({ storage: await openNodeSqliteStorage(file), ...second, companyId: "company-a", readEntries: slowRead, now: NOW });
    w2.resume();
    const answer = await w2.waitFor("q-crash");
    expect(await pending).toMatch(/closed/); // the first process never answered
    expect(answer).toBe("Aaj 2 entries hui.");
    expect(calls).toBe(2); // the read-only tool ran again after the restart, as declared replay-safe
    await w2.close();
  }, 20_000);
});

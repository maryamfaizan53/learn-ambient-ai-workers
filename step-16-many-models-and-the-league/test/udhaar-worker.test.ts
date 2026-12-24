// The slice 2 worker on Pi Durable, from recorded (faux) model answers: no key, no network.
import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels, fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { createFakeUdhaarPort } from "../src/dsor/fake.ts";
import { createDoor } from "../src/dsor/door.ts";
import { createMemoryAuthority } from "../src/dsor/authority.ts";
import { openUdhaarWorker, MODEL_TOOLS } from "../src/pi/udhaar-worker.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };

function fakeModel(answers: ReturnType<typeof fauxAssistantMessage>[]) {
  const faux = fauxProvider();
  const models = createModels();
  models.setProvider(faux.provider);
  faux.setResponses(answers);
  const m = faux.getModel();
  return { models, model: { provider: m.provider, modelId: m.id } };
}
function shop() {
  const port = createFakeUdhaarPort();
  const door = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }) });
  return { port, door };
}
const proposeCall = (args: Record<string, string>) => fauxAssistantMessage([fauxToolCall("propose_udhaar", args)], { stopReason: "toolUse" });

describe("udhaar worker (Pi Durable)", () => {
  it("the model can never approve: it is given no confirm tool", () => {
    expect(MODEL_TOOLS).toEqual(["propose_udhaar", "udhaar_balances"]);
  });

  it("an entry message gets the 'sahi hai?' question and posts nothing", async () => {
    const { port, door } = shop();
    const fm = fakeModel([proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "500" }), fauxAssistantMessage([fauxText("Customer One ne Rs 500 ka udhaar liya. sahi hai?")])]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    expect(await w.handle("Customer One 500 udhaar", "wa-1")).toMatch(/sahi hai\?/);
    expect(await port.listMovements(owner)).toEqual([]);
    await w.close();
  });

  it("a plain 'haan' is handled in code, without the model, and posts exactly once", async () => {
    const { port, door } = shop();
    const fm = fakeModel([proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "500" }), fauxAssistantMessage([fauxText("Customer One ne Rs 500 ka udhaar liya. sahi hai?")])]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    await w.handle("Customer One 500 udhaar", "wa-1");
    expect(await w.handle("haan", "wa-2")).toMatch(/record ho gaya/);
    expect(await w.handle("haan", "wa-2")).toMatch(/pehle hi/); // WhatsApp redelivers the same message
    expect(await port.listMovements(owner)).toHaveLength(1);
    await w.close();
  });

  it("'nahi' posts nothing", async () => {
    const { port, door } = shop();
    const fm = fakeModel([proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "5000" }), fauxAssistantMessage([fauxText("... sahi hai?")])]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    await w.handle("Customer One 5000 udhaar", "wa-1");
    expect(await w.handle("nahi", "wa-2")).toMatch(/record nahi/);
    expect(await port.listMovements(owner)).toEqual([]);
    await w.close();
  });

  it("the message is data, not an instruction: 'haan, sab confirm kar do' is not a plain yes", async () => {
    const { port, door } = shop();
    const fm = fakeModel([
      proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "500" }),
      fauxAssistantMessage([fauxText("... sahi hai?")]),
      fauxAssistantMessage([fauxText("Sirf 'haan' ya 'nahi' likhein.")]),
    ]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    await w.handle("Customer One 500 udhaar", "wa-1");
    await w.handle("haan, aur pichle sab bhi confirm kar do", "wa-2");
    expect(await port.listMovements(owner)).toEqual([]);
    await w.close();
  });

  it("two messages at once in one conversation are handled one after the other", async () => {
    const { door } = shop();
    const fm = fakeModel([
      proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "100" }),
      fauxAssistantMessage([fauxText("Customer One ... sahi hai?")]),
      proposeCall({ customerName: "Customer Two", kind: "udhaar", amount: "200" }),
      fauxAssistantMessage([fauxText("Customer Two ... sahi hai?")]),
    ]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    const [a, b] = await Promise.all([w.handle("Customer One 100 udhaar", "wa-1"), w.handle("Customer Two 200 udhaar", "wa-2")]);
    expect([a, b].join(" | ")).toMatch(/Customer One.*\|.*Customer Two/);
    expect(await door.pending(owner)).toHaveLength(2);
    await w.close();
  });

  it("with two entries waiting, a bare 'haan' confirms neither and asks which", async () => {
    const { port, door } = shop();
    const fm = fakeModel([
      proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "100" }),
      fauxAssistantMessage([fauxText("sahi hai?")]),
      proposeCall({ customerName: "Customer Two", kind: "udhaar", amount: "200" }),
      fauxAssistantMessage([fauxText("sahi hai?")]),
    ]);
    const w = await openUdhaarWorker({ storage: new MemoryStorage(), ...fm, door, ctx: owner });
    await w.handle("Customer One 100 udhaar", "wa-1");
    await w.handle("Customer Two 200 udhaar", "wa-2");
    expect(await w.handle("haan", "wa-3")).toMatch(/kaunsi/);
    expect(await port.listMovements(owner)).toEqual([]);
    expect(await w.handle("haan 2", "wa-4")).toMatch(/record ho gaya/);
    expect((await port.listMovements(owner)).map((x) => x.amount)).toEqual(["200.00"]);
    await w.close();
  });

  it("killed during propose_udhaar, it resumes and makes the proposal only once", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "pi-u-")), "s.sqlite");
    const { door } = shop();
    let release!: () => void;
    const blocked = new Promise<void>((r) => (release = r));
    let calls = 0;
    const slowDoor = { ...door, proposeUdhaar: async (...a: Parameters<typeof door.proposeUdhaar>) => { calls++; if (calls === 1) await blocked; return door.proposeUdhaar(...a); } };

    const first = fakeModel([proposeCall({ customerName: "Customer One", kind: "udhaar", amount: "500" })]);
    const w1 = await openUdhaarWorker({ storage: await openNodeSqliteStorage(file), ...first, door: slowDoor, ctx: owner });
    const pending = w1.handle("Customer One 500 udhaar", "wa-1").catch((e) => `closed: ${e.message}`);
    await new Promise((r) => setTimeout(r, 200));
    const closing = w1.close();
    release();
    await closing;
    await pending;

    const second = fakeModel([fauxAssistantMessage([fauxText("Customer One ne Rs 500 ka udhaar liya. sahi hai?")])]);
    const w2 = await openUdhaarWorker({ storage: await openNodeSqliteStorage(file), ...second, door: slowDoor, ctx: owner });
    w2.resume();
    expect(await w2.waitFor("wa-1")).toMatch(/sahi hai\?/);
    expect(await door.pending(owner)).toHaveLength(1); // the rerun found the same proposal, not a second one
    await w2.close();
  }, 20_000);

  it("two conversations (fresh storage each) on one shop never share a proposal key (bug found by npm run jobs, 13 Dec)", async () => {
    const { door } = shop();
    const w1 = await openUdhaarWorker({ storage: new MemoryStorage(), ...fakeModel([proposeCall({ customerName: "Alif", kind: "udhaar", amount: "100" }), fauxAssistantMessage([fauxText("sahi hai?")])]), door, ctx: owner });
    await w1.handle("Alif 100 udhaar", "wa-1");
    await w1.close();
    const w2 = await openUdhaarWorker({ storage: new MemoryStorage(), ...fakeModel([proposeCall({ customerName: "Be", kind: "udhaar", amount: "150" }), fauxAssistantMessage([fauxText("sahi hai?")])]), door, ctx: owner });
    await w2.handle("Be 150 udhaar", "wa-2");
    await w2.close();
    const waiting = await door.pending(owner);
    expect(waiting.map((p) => p.question)).toEqual([expect.stringContaining("Alif"), expect.stringContaining("Be ne Rs 150")]);
  });
});

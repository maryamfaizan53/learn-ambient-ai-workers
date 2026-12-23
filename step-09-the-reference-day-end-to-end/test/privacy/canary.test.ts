// Step 31 canaries: unique made-up personal values are planted in an owner's message, then searched for
// in everything the model was sent. Recorded (faux) model answers: no key, no network.
import { describe, expect, it } from "vitest";
import { createModels, fauxAssistantMessage, fauxProvider, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
import { MemoryStorage } from "@earendil-works/pi-durable";
import { createFakeUdhaarPort } from "../../src/dsor/fake.ts";
import { createDoor } from "../../src/dsor/door.ts";
import { createMemoryAuthority } from "../../src/dsor/authority.ts";
import { openUdhaarWorker } from "../../src/pi/udhaar-worker.ts";
import { createPrivacy } from "../../src/privacy/privacy.ts";

const owner = { companyId: "shop-a", userId: "owner-a" };
const CANARY_NAME = "Canary Qamarzad";
const CANARY_PHONE = "0301-7654321";

describe("canaries: what the model is sent", () => {
  it("a known customer's name and a phone number never reach the model; the door and the owner see the real name", async () => {
    const port = createFakeUdhaarPort();
    await port.addCustomer(owner, CANARY_NAME);
    const door = createDoor({ port, authority: createMemoryAuthority({ "shop-a": { "owner-a": "owner" } }) });
    const sent: string[] = [];
    const faux = fauxProvider();
    faux.setResponses([
      (context) => {
        const seen = JSON.stringify(context); sent.push(seen);
        const placeholder = /\[C:[0-9a-f]{6}\]/.exec(seen)?.[0] ?? "missing";
        return fauxAssistantMessage([fauxToolCall("propose_udhaar", { customerName: placeholder, kind: "udhaar", amount: "500" })], { stopReason: "toolUse" });
      },
      (context) => {
        const seen = JSON.stringify(context); sent.push(seen);
        const placeholder = /\[C:[0-9a-f]{6}\]/.exec(seen)?.[0] ?? "missing";
        return fauxAssistantMessage([fauxText(`${placeholder} ne Rs 500 ka udhaar liya. sahi hai?`)]);
      },
    ]);
    const models = createModels(); models.setProvider(faux.provider);
    const m = faux.getModel();
    const w = await openUdhaarWorker({
      storage: new MemoryStorage(), models, model: { provider: m.provider, modelId: m.id }, door, ctx: owner,
      privacy: createPrivacy(() => port.listCustomers(owner)),
    });
    const reply = await w.handle(`${CANARY_NAME} ko 500 udhaar diya, number ${CANARY_PHONE}`, "wa-1");
    expect(sent).toHaveLength(2);
    for (const s of sent) {
      expect(s).not.toContain("Qamarzad");
      expect(s).not.toContain("7654321");
    }
    expect(reply).toContain(CANARY_NAME);
    const pending = await door.pending(owner);
    expect(pending).toHaveLength(1);
    expect(pending[0].question).toContain(CANARY_NAME); // the door got the real name back, not a placeholder
    await w.close();
  });
});

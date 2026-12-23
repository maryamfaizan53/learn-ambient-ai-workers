// D10 (step 28, the founder's "54 agree", 14 Dec 2026): a request body is never read past a limit.
import { describe, expect, it } from "vitest";
import { limitBody } from "../../src/worker/body-limit.ts";

const post = (body: string | ReadableStream<Uint8Array>, headers: Record<string, string> = {}) => new Request("https://ledger.test/api/v1/x", { method: "POST", body, headers, duplex: "half" } as any);

describe("limitBody", () => {
  it("passes a small body through unchanged", async () => {
    const r = await limitBody(post(JSON.stringify({ a: 1 }), { "content-type": "application/json" }), 1024);
    expect(r instanceof Request).toBe(true);
    expect(await (r as Request).json()).toEqual({ a: 1 });
  });
  it("refuses a declared size over the limit without reading it", async () => {
    const r = await limitBody(post("x".repeat(10), { "content-length": "5000" }), 1024);
    expect((r as Response).status).toBe(413);
  });
  it("refuses a streamed body that grows past the limit", async () => {
    const stream = new ReadableStream({ start(c) { for (let i = 0; i < 10; i++) c.enqueue(new TextEncoder().encode("x".repeat(200))); c.close(); } });
    const r = await limitBody(post(stream), 1024);
    expect((r as Response).status).toBe(413);
  });
  it("leaves GET requests alone", async () => {
    const g = new Request("https://ledger.test/api/v1/balances");
    expect(await limitBody(g, 10)).toBe(g);
  });
});

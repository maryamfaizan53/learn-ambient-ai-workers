// The check must tell a refused gateway token from a refused Groq key, and never print either.
import { describe, expect, it } from "vitest";
import { checkAll, checkGateway } from "../../scripts/check-gateway.ts";

const env = { CLOUDFLARE_ACCOUNT_ID: "account-123456", CLOUDFLARE_GATEWAY_ID: "gateway-123", CLOUDFLARE_GATEWAY_TOKEN: "token-abcdef" };
const gateway = (mine: [number, string], wrong: [number, string]) => async (_: string, h: Record<string, string>) => {
  const [status, text] = h["cf-aig-authorization"] === "Bearer token-abcdef" ? mine : wrong;
  return { status, text };
};
const last = async (...a: Parameters<typeof checkGateway>) => (await checkGateway(...a)).at(-1);

describe("check-gateway", () => {
  it("names the credential that failed", async () => {
    expect(await last(env, gateway([200, "{}"], [401, "no"]))).toContain("both work");
    expect(await last(env, gateway([401, "Unauthorized"], [401, "Unauthorized"]))).toContain("replace CLOUDFLARE_GATEWAY_TOKEN");
    expect(await last(env, gateway([401, "Invalid API Key"], [401, "Unauthorized"]))).toContain("Groq key stored in the gateway");
    expect(await last(env, gateway([200, "{}"], [200, "{}"]))).toContain("Authenticated Gateway");
    expect(await last(env, gateway([400, '{"error":[{"code":2001,"message":"Please configure AI Gateway"}]}'], [401, "no"]))).toContain("set CLOUDFLARE_GATEWAY_ID");
    expect(await last(env, gateway([500, "x"], [401, "no"]))).toContain("not a credential problem");
  });
  it("asks nothing while a name is missing, and sees a pasted quote", async () => {
    const never = async () => { throw new Error("asked"); };
    expect(await last({ ...env, CLOUDFLARE_GATEWAY_TOKEN: "" }, never)).toContain("fill the missing name");
    expect((await checkGateway({ ...env, CLOUDFLARE_GATEWAY_TOKEN: '"token-abcdef"' }, gateway([401, "a"], [401, "a"]))).join("\n")).toContain("a quote");
  });
  it("prints no value, also when the answer repeats one", async () => {
    const said = (await checkGateway(env, gateway([401, "bad token-abcdef for account-123456"], [401, "no"]))).join("\n");
    for (const v of Object.values(env)) expect(said).not.toContain(v);
  });
  it("compares every step's .env by letter, tries each setting once and prints no value", async () => {
    const other = { ...env, CLOUDFLARE_GATEWAY_TOKEN: "token-zzzzzz", GROQ_API_KEY: "gsk-secret-1" };
    let asked = 0;
    const g = gateway([401, "a"], [200, "{}"]);
    const said = (await checkAll([{ step: "step-02", env: { GROQ_API_KEY: "gsk-secret-1" } }, { step: "step-03", env }, { step: "step-04", env: other }, { step: "step-05", env }], async (u, h) => (asked++, g(u, h)))).join("\n");
    expect(said).toContain("CLOUDFLARE_GATEWAY_TOKEN: step-02 missing, step-03 A, step-04 B, step-05 A");
    expect(said).toContain("GROQ_API_KEY: step-02 A, step-03 missing, step-04 A, step-05 missing");
    expect(asked).toBe(5);
    for (const v of Object.values(other).concat(Object.values(env))) expect(said).not.toContain(v);
  });
  it("tries a token pasted with Bearer again without it", async () => {
    const pasted = { ...env, CLOUDFLARE_GATEWAY_TOKEN: "Bearer token-abcdef" };
    const said = await checkGateway(pasted, gateway([200, "{}"], [401, "no token-abcdef"]));
    expect(said.join("\n")).toContain("holds the word Bearer and a space inside");
    expect(said.at(-1)).toContain("the token is good, the line is not");
    expect((await checkGateway(pasted, gateway([401, "no token-abcdef"], [401, "no token-abcdef"]))).at(-1)).toContain("replace CLOUDFLARE_GATEWAY_TOKEN");
    expect(said.join("\n")).not.toContain("token-abcdef");
  });
});

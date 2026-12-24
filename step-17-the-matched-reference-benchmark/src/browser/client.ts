// Step 13: how the rest of the worker reaches a company's browser. The company is the caller's, verified; it picks the
// object, and the object checks it again.
import type { PortalActions } from "../policy/wire.ts";
import type { BrowserRun } from "./store.ts";
import type { TakeOver } from "./takeover.ts";

type Rpc = {
  fetchStatement(company: string, portal: string, key: string): Promise<BrowserRun>;
  submitAdvice(company: string, a: Parameters<PortalActions["submitAdvice"]>[0]): ReturnType<PortalActions["submitAdvice"]>;
  adviceReceipt(company: string, key: string): ReturnType<PortalActions["adviceReceipt"]>;
  run(company: string, id: string): Promise<BrowserRun | undefined>;
  takeOver(company: string, id: string, person: string): Promise<string | undefined>;
  handBack(company: string, id: string, person: string): Promise<BrowserRun | undefined>;
  wake(company: string): Promise<{ stopped: number; resumed: number }>;
};
export type RunnerNamespace = { idFromName(name: string): unknown; get(id: any): unknown };
export type BrowserClient = PortalActions & TakeOver & { fetchStatement(portal: string, key: string): Promise<BrowserRun>; wake(): Promise<{ stopped: number; resumed: number }> };

export function browserClient(ns: RunnerNamespace, company: string): BrowserClient {
  const r = ns.get(ns.idFromName(company)) as Rpc;
  return {
    fetchStatement: (portal, key) => r.fetchStatement(company, portal, key),
    submitAdvice: (a) => r.submitAdvice(company, a),
    adviceReceipt: (key) => r.adviceReceipt(company, key),
    run: (id) => r.run(company, id),
    takeOver: (id, person) => r.takeOver(company, id, person),
    handBack: (id, person) => r.handBack(company, id, person),
    wake: () => r.wake(company),
  };
}

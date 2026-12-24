// Step 14: how the rest of the worker reaches a company's computer. The company is the caller's, verified; it picks the
// object, and the object checks it again.
import type { ComputerRun } from "./store.ts";

type Rpc = { prepareClose(company: string, month: string): Promise<ComputerRun | undefined>; wake(company: string): Promise<{ idleStopped: boolean; purged: number }> };
export type ComputerNamespace = { idFromName(name: string): unknown; get(id: any): unknown };
export type ComputerClient = { prepareClose(month: string): Promise<ComputerRun | undefined>; wake(): Promise<{ idleStopped: boolean; purged: number }> };

export function computerClient(ns: ComputerNamespace, company: string): ComputerClient {
  const r = ns.get(ns.idFromName(company)) as Rpc;
  return { prepareClose: (month) => r.prepareClose(company, month), wake: () => r.wake(company) };
}

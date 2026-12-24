// A scripted stand-in for a model, for tests with no key: the classes come from words and amounts, the options and the
// brief are written here. It proves the worker's code over a whole day. It is never evidence about any provider.
import { codeBaseline } from "../alerts/run.ts";
import { AT_0800, AT_0830 } from "../duties/harness.ts";
import type { DayModel } from "./run.ts";

export const STAND_IN_BRIEF = "Balance 210,000 [sb-bank-2027-03-03]. Due this week: Metro Flour MF-2291, 84,000, Friday 5 March, in the approved run [sb-doc-mf-2291]; payroll 120,000 on Friday [sb-doc-payroll-march]. Open for the close: the fuel receipt question [sb-doc-close-question-fuel-receipt] and the cash withdrawal question [sb-doc-close-question-cash-withdrawal].";
export function standIn(over: Partial<DayModel> = {}): DayModel {
  // It answers from the prompt, not from a counter, so a run repeated after a crash gets the same answer again.
  const propose: DayModel["propose"] = async (_system, user) => ({ ok: true, value: structuredClone(/the earlier options were/.test(user) ? AT_0830 : AT_0800) });
  return { classify: codeBaseline.propose(), propose, ask: async () => ({ text: STAND_IN_BRIEF }), ...over };
}

// Name matching (failure case 1). Run 2 of `npm run jobs` (13 Dec) showed short names wrongly matched:
// "Be" and "Te" were offered as "Pe wale hi?", and the yes merged them into Pe.
import { describe, expect, it } from "vitest";
import { matchName } from "../src/udhaar/names.ts";

const pe = [{ id: "c-pe", name: "Pe" }];
describe("matchName", () => {
  it("still catches a real spelling variant", () => {
    expect(matchName("Ahmad", [{ id: "c1", name: "Ahmed" }])).toMatchObject({ kind: "similar", id: "c1" });
  });
  it("never offers a merge for different short names", () => {
    expect(matchName("Be", pe)).toEqual({ kind: "new" });
    expect(matchName("Te", pe)).toEqual({ kind: "new" });
  });
  it("never offers a merge for different names one letter apart at the start", () => {
    expect(matchName("Bilal", [{ id: "c1", name: "Hilal" }])).toEqual({ kind: "new" });
  });
  it("exact match ignores case and spaces", () => {
    expect(matchName("  pe ", pe)).toEqual({ kind: "exact", id: "c-pe" });
  });
});

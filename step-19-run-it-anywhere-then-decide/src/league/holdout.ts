// Step 16: the holdout, cases nobody working in this repo has seen. They live outside it; only their hash and the results
// come in. Reading them from inside the repo is refused, so they can't be committed by mistake and then tuned on.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, isAbsolute } from "node:path";
import { parse } from "yaml";
import { QualSuite } from "../models/qualify.ts";
import type { Cases } from "./league.ts";

/** Is this folder inside a repo of ours? `root` is the repo's top folder. */
export function insideRepo(dir: string, root: string): boolean {
  let real = dir;
  while (!existsSync(real) && dirname(real) !== real) real = dirname(real); // a folder still to be made
  const rel = relative(realpathSync(root), join(realpathSync(real), relative(real, dir)));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export function readHoldout(dir: string | undefined, duty: string, root: string): { suite: QualSuite; cases: Cases } {
  if (!dir) throw new Error("HOLDOUT_DIR is not set: the holdout is fetched by CI from its own place");
  if (insideRepo(dir, root)) throw new Error("the holdout may not be inside the repo: a case the coding agent can read is not held out");
  const text = readFileSync(join(dir, `${duty}.yaml`), "utf8");
  const suite = QualSuite.parse(parse(text));
  if (suite.duty !== duty) throw new Error(`the holdout file for ${duty} is about ${suite.duty}`);
  return { suite, cases: { from: "holdout", id: createHash("sha256").update(JSON.stringify(suite)).digest("hex").slice(0, 16) } };
}

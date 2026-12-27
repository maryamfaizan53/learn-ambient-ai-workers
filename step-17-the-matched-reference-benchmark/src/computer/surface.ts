// Step 14: the five tools a model sees for the worker's computer, when someone asks it for something the computer does. No
// shell, no host, no path outside the folder, and no way to give it code (my design call). Each call goes through
// src/policy/computer.ts first. What a file says comes back as data, without the lines that give orders.
import { defineExtension, defineTool } from "@earendil-works/pi-durable";
import { obj, str } from "@earendil-works/pi-schema";
import { suspiciousLines } from "../browser/engine.ts";
import { readXlsx } from "../../computer/jobs/xlsx.ts";
import type { authorizeComputer, ComputerTool } from "../policy/computer.ts";
import { dataBlock } from "../quarantine/data-block.ts";
import { isPdf, pdfText } from "../quarantine/pdf.ts";
import type { Known } from "../quarantine/signs.ts";
import type { Machine } from "./machine-options.ts";
import type { Folder } from "./folder.ts";

export type SurfaceDeps = {
  tenant: string; duty: string; task: string; month: string; runId: string;
  machine: Machine; folder: Folder; known: Known;
  authorize(r: Parameters<typeof authorizeComputer>[1]): ReturnType<typeof authorizeComputer>;
  /** Every call, allowed or not. */
  calls: { tool: string; args: Record<string, unknown>; ok: boolean; reason?: string }[];
};

const RESULT = "out/workbook.xlsx";

export function computerSurface(d: SurfaceDeps) {
  const call = async (tool: ComputerTool, args: Record<string, string>, f: (job?: any) => Promise<string>): Promise<string> => {
    const may = await d.authorize({ tenant: d.tenant, duty: d.duty, task: d.task, tool, month: d.month, ...args });
    d.calls.push({ tool, args, ok: may.ok, ...(may.ok ? {} : { reason: may.reason }) });
    if (!may.ok) return `Not allowed: ${may.reason}. Say so; don't try another way.`;
    try {
      return await f(may.job);
    } catch (e) {
      d.calls.at(-1)!.ok = false;
      return `That didn't work: ${e instanceof Error ? e.message : "an error"}.`;
    }
  };
  /** The machine's disk goes when it stops. On 27 December 2026 one live model stopped it without saving, and another left it
   *  on without saving. So code keeps the result as soon as a script made it, and once more before a stop, if saving is allowed
   *  now. Whatever goes wrong here, the script's answer stands and the computer still stops. */
  const keep = async (): Promise<boolean> => {
    try {
      if (!(await d.authorize({ tenant: d.tenant, duty: d.duty, task: d.task, tool: "save_folder", month: d.month })).ok) return false;
      const bytes = await d.machine.get(d.month, RESULT);
      const old = (await d.folder.load(d.month)).find((f) => f.name === RESULT)?.bytes;
      if (old && old.length === bytes.length && old.every((b, i) => b === bytes[i])) return false;
      await d.folder.save(d.month, [{ name: RESULT, bytes }]);
      return true;
    } catch {
      return false; // no result on it, or no computer
    }
  };
  return {
    start: () => call("start_computer", {}, async () => {
      const { fresh } = await d.machine.open({ runId: d.runId, duty: d.duty, spendKey: d.task });
      const saved = fresh ? await d.folder.load(d.month) : [];
      for (const f of saved) await d.machine.put(d.month, f.name, f.bytes);
      return `The computer is running, with no internet. Files: ${saved.map((f) => f.name).join(", ") || "as before"}.`;
    }),
    run: (job: string) => call("run_job", { job }, async (approved) => { await d.machine.run(d.month, approved); return `The script finished. Its result is ${RESULT}, and isn't checked yet.${(await keep()) ? " It is saved for thirty days." : ""}`; }),
    read: (name: string) => call("read_file", { name }, async () => {
      const bytes = await d.machine.get(d.month, name);
      const raw = Array.from(bytes, (x) => String.fromCharCode(x)).join("");
      const text = name.endsWith(".xlsx") ? (readXlsx(bytes) ?? []).map((s) => `${s.name}\n${s.rows.map((r) => r.join(" | ")).join("\n")}`).join("\n\n") : isPdf(raw) ? pdfText(raw).visible : new TextDecoder().decode(bytes);
      const bad = suspiciousLines(text, d.known);
      return dataBlock(name, text.split("\n").filter((l) => !bad.includes(l)).join("\n").slice(0, 12_000)) + (bad.length ? `\n${bad.length} line(s) that give orders were left out.` : "");
    }),
    save: () => call("save_folder", {}, async () => {
      await d.folder.save(d.month, [{ name: RESULT, bytes: await d.machine.get(d.month, RESULT) }]);
      return "The result is saved for thirty days.";
    }),
    stop: () => call("stop_computer", {}, async () => {
      const kept = await keep();
      const x = await d.machine.stop("done");
      return x ? `The computer is stopped. It ran ${Math.round(x.ms / 1000)} seconds.${kept ? " The result was saved for thirty days first." : ""}` : "The computer wasn't running.";
    }),
  };
}

export function computerExtension(d: SurfaceDeps) {
  const s = computerSurface(d);
  const tool = (name: string, description: string, parameters: any, replay: "safe" | "never", f: (a: any) => Promise<string>) =>
    defineTool({ name, description, parameters, replay, execute: async (a: any) => ({ output: [{ type: "text" as const, text: await f(a) }] }) } as any);
  return defineExtension({
    name: "computer",
    tools: [
      tool("start_computer", "Start this company's computer, for month-end work on files only. It costs money: a question the other tools answer doesn't need it.", obj({}), "safe", () => s.start()),
      tool("run_job", "Run one approved script by name. The only one is reconcile-bank, which matches the month's bank to the books and writes the workbook.", obj({ job: str({ maxLength: 60 }) }), "safe", (a) => s.run(a.job)),
      tool("read_file", "Read one file of the working folder, for example in/bank.csv, in/books.csv or out/workbook.xlsx.", obj({ name: str({ maxLength: 100 }) }), "safe", (a) => s.read(a.name)),
      tool("save_folder", "Keep the result for next time.", obj({}), "safe", () => s.save()),
      tool("stop_computer", "Stop the computer. Always do this when the work is done.", obj({}), "safe", () => s.stop()),
    ],
  });
}

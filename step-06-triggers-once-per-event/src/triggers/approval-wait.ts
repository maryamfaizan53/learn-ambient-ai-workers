// Step 6: a duty run that waits for the owner's approval holds no process. The wait is a Pi Durable task asleep on a
// signal key (one per task revision), with a deadline; the Harness tells the host through `onWake` when it next needs
// to run, so the Durable Object arms an alarm and sleeps. The owner's answer arrives as a signal (the host
// authenticates the sender first: Pi checks nobody) and wakes it; an answer after the deadline is refused.
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { createRegistry, defineExtension, defineSignal, defineTask, Harness, type Wake } from "@earendil-works/pi-durable";
import { obj, str } from "@earendil-works/pi-schema";

export const Approval = defineSignal({ name: "ledger.approval", version: 1, schema: obj({ answer: str(), by: str() }) });

export type WaitInput = { orgId: string; taskId: string; revision: number; until: number };
export type WaitResult = { answer: string; by: string } | { expired: true };
type WaitState = { phase: "wait" } | { phase: "woken" };

export const approvalKey = (i: Pick<WaitInput, "taskId" | "revision">) => `approval-${i.taskId}-r${i.revision}`;

export const ApprovalWait = defineTask<WaitInput, WaitState, WaitResult>({
  name: "ledger.approval-wait",
  version: 1,
  initial: () => ({ phase: "wait" }),
  phases: {
    wait: (task, runtime, context) => runtime.commit(() => ({ status: "sleeping", signals: [Approval.key(approvalKey(task.input))], until: task.input.until, checkpoint: { phase: "woken" } }), context),
    woken: async (task, runtime, context) => {
      const s = await runtime.readSignal(Approval, approvalKey(task.input), context);
      const result: WaitResult = s?.kind === "value" ? { answer: s.value.answer, by: s.value.by } : { expired: true };
      await runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result } }), context);
    },
  },
  abort: (_task, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), context),
});

export const approvalExtension = defineExtension({ name: "ledger-approval-wait", tasks: [ApprovalWait] });

/** Opens the Harness for duty runs. `onWake` is the host's alarm; `now` and `setTimer` let tests run a fake clock. */
export async function openDutyRuns(opts: { storage: Parameters<typeof Harness.open>[0]; models: Parameters<typeof Harness.open>[1]["models"]; onWake: (w: Wake) => void; now?: () => number; setTimer?: Parameters<typeof Harness.open>[1]["setTimer"] }) {
  const context = BACKGROUND_CONTEXT;
  const registry = createRegistry();
  registry.install(approvalExtension);
  const harness = await Harness.open(opts.storage, { models: opts.models, registry, onWake: opts.onWake, ...(opts.now ? { now: opts.now } : {}), ...(opts.setTimer ? { setTimer: opts.setTimer } : {}) }, context);
  const root = await harness.root(context);
  return {
    harness,
    /** Starts the wait for one task revision's approval. */
    wait: async (input: WaitInput) => {
      const id = await root.commit((tx) => tx.createTask(ApprovalWait, input, { ownership: { kind: "conversation" }, background: true }), context);
      harness.resume(); // start scheduling: the task runs its first phase and parks
      return id;
    },
    /** The host's alarm fired: run whatever is due. */
    alarm: () => harness.resume(),
    /** Delivers the owner's answer. The caller has already checked it came from the owner's verified identity. */
    answer: (taskId: Parameters<Harness["signal"]>[0], input: Pick<WaitInput, "taskId" | "revision">, value: { answer: string; by: string }) => harness.signal(taskId, Approval, approvalKey(input), value, context),
    /** Waits for the task to end; its result, or `aborted`. */
    result: async (taskId: Parameters<Harness["waitForTask"]>[0]): Promise<WaitResult | { aborted: true }> => {
      const t = await harness.waitForTask(taskId, context);
      const o = t.state.outcome as { status: string; result?: WaitResult };
      return o.status === "completed" && o.result ? o.result : { aborted: true };
    },
    close: () => harness.close(context),
  };
}

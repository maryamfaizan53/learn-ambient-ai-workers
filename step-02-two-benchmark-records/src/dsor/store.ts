// Where the door keeps what must outlive a process: waiting proposals, the decision log, and the reply
// given to each message (so a redelivered "haan" never posts twice). Memory for tests; Neon in production.
import type { NameMatch } from "../udhaar/names.ts";
import type { MovementKind, TenantContext } from "./types.ts";

export type ProposalState = "pending" | "posted" | "discarded" | "unknown";
export type StoredProposal = { id: string; messageId: string; name: string; kind: MovementKind; amount: string; match: NameMatch; state: ProposalState };
export type Decision = {
  at: string;
  operation: "propose_udhaar" | "confirm_udhaar" | "udhaar_balances" | "import_opening_balances" | "daily_list" | "export_books";
  userId: string;
  outcome: "allowed" | "refused" | "intent" | "posted" | "duplicate" | "discarded" | "outcome_unknown";
  reason?: string;
  ref?: string;
};

export interface DoorStore {
  /** Inserts unless a proposal for this message exists; true if inserted. */
  putProposal(ctx: TenantContext, p: StoredProposal): Promise<boolean>;
  getByMessage(ctx: TenantContext, messageId: string): Promise<StoredProposal | undefined>;
  getById(ctx: TenantContext, id: string): Promise<StoredProposal | undefined>;
  setState(ctx: TenantContext, id: string, state: ProposalState): Promise<void>;
  /** Moves a proposal from pending to `to` in one step; false if it was no longer pending (someone else answered). */
  claim(ctx: TenantContext, id: string, to: Exclude<ProposalState, "pending">): Promise<boolean>;
  listPending(ctx: TenantContext): Promise<StoredProposal[]>;
  appendDecision(ctx: TenantContext, d: Decision): Promise<void>;
  listDecisions(ctx: TenantContext): Promise<Decision[]>;
  /** Keeps the first reply for a message. */
  putReply(ctx: TenantContext, messageId: string, reply: string): Promise<void>;
  getReply(ctx: TenantContext, messageId: string): Promise<string | undefined>;
}

export function createMemoryDoorStore(): DoorStore {
  const proposals = new Map<string, StoredProposal[]>();
  const decisions = new Map<string, Decision[]>();
  const replies = new Map<string, Map<string, string>>();
  const of = <T>(m: Map<string, T>, c: string, init: () => T) => m.get(c) ?? (m.set(c, init()), m.get(c)!);
  const copy = (p: StoredProposal) => structuredClone(p);
  return {
    async putProposal(ctx, p) {
      const list = of(proposals, ctx.companyId, () => [] as StoredProposal[]);
      if (list.some((x) => x.messageId === p.messageId)) return false;
      list.push(copy(p));
      return true;
    },
    async getByMessage(ctx, messageId) {
      const p = proposals.get(ctx.companyId)?.find((x) => x.messageId === messageId);
      return p && copy(p);
    },
    async getById(ctx, id) {
      const p = proposals.get(ctx.companyId)?.find((x) => x.id === id);
      return p && copy(p);
    },
    async setState(ctx, id, state) {
      const p = proposals.get(ctx.companyId)?.find((x) => x.id === id);
      if (p) p.state = state;
    },
    async claim(ctx, id, to) {
      const p = proposals.get(ctx.companyId)?.find((x) => x.id === id);
      if (!p || p.state !== "pending") return false;
      p.state = to; // no await between the check and the change: one answer wins
      return true;
    },
    async listPending(ctx) {
      return (proposals.get(ctx.companyId) ?? []).filter((p) => p.state === "pending").map(copy);
    },
    async appendDecision(ctx, d) {
      of(decisions, ctx.companyId, () => [] as Decision[]).push({ ...d });
    },
    async listDecisions(ctx) {
      return (decisions.get(ctx.companyId) ?? []).map((d) => ({ ...d }));
    },
    async putReply(ctx, messageId, reply) {
      const m = of(replies, ctx.companyId, () => new Map<string, string>());
      if (!m.has(messageId)) m.set(messageId, reply);
    },
    async getReply(ctx, messageId) {
      return replies.get(ctx.companyId)?.get(messageId);
    },
  };
}

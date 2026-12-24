// Step 13: once the approved run's day has come, ask the owner whether to tell the supplier so on its portal. It opens a
// task with one option; it sends nothing. Only her approval of that exact advice, in her inbox, can.
import type { DutyStore } from "../duties/store.ts";
import type { AdviceOption } from "../policy/actions.ts";
import type { Books } from "../money/ledger.ts";
import { addDays, pakistanDate } from "../money/index.ts";
import type { Records } from "../records/index.ts";
import type { CompanyBrowser } from "./company-file.ts";
import { DUTY } from "./engine.ts";

export async function offerAdvices(d: { orgId: string; file: CompanyBrowser; records: Pick<Records, "startTask">; duties: Pick<DutyStore, "get">; books: Books; now: string }): Promise<number> {
  const duty = await d.duties.get(d.orgId, DUTY);
  if (duty?.status !== "active") return 0;
  const today = pakistanDate(d.now);
  let opened = 0;
  for (const p of d.file.portals.filter((x) => x.submits.includes("remittance-advice"))) {
    for (const b of d.books.bills.filter((x) => x.supplier === p.supplier)) {
      const paid = d.books.ledger.movements.find((m) => m.kind === "payment" && m.invoice === b.invoice && m.date <= today && m.date >= addDays(today, -7));
      if (!paid) continue;
      const id = `advice-${p.id}-${b.invoice}-${paid.date}`;
      const option: AdviceOption = { id: `advice-${b.invoice}`, kind: "advice", invoice: b.invoice, date: paid.date, portal: p.id, supplier: p.supplier };
      const r = await d.records.startTask(d.orgId, `${DUTY}/${id}`, { id, duty: DUTY, title: `Tell ${p.supplier} that ${b.invoice} is paid`, dutyVersion: duty.currentVersion },
        { reason: `Your approved run pays ${b.invoice} (${p.supplier}) on ${paid.date} [${paid.source}]. Their portal takes a payment advice, so they can match it.`, options: [option], rejected: [], flags: [], notify: true },
        (revision) => ({ drafts: [], entry: { taskId: id, revision, actionKey: `${id}:r1`, kind: "notification", text: `${b.invoice} is in the run of ${paid.date}. If it was paid, shall I upload the payment advice to ${p.supplier}'s portal? Open the item to see exactly what I'd send. I send nothing without your approval.`, deliverAt: d.now } }));
      if (r.created) opened++;
    }
  }
  return opened;
}

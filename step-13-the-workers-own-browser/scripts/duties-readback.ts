// Step 5 evidence: Nadia's four duties read back from their records, for the read-back transcript a classmate
// playing Nadia answers. Prints each duty's read-back and the version waiting for her yes. No model, no database:
// in-memory records, synthetic data.
import { requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createMemoryDutyStore } from "../src/duties/store.ts";

const store = createMemoryDutyStore();
for (const d of NADIA_DUTIES) {
  const r = await requestChange(store, NADIA, d.change, d.words);
  console.log(`\n## ${d.change.duty_id}${d.activateNow ? "" : " (stays a draft until step 11)"}\n\nHer words: ${d.words}\n\nRead-back: ${r.ok ? r.readBack : r.reason}\n\nReply "haan" to activate.`);
}

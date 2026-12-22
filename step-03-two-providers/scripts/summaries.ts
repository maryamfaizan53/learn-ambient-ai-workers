// npm run summaries            -> lists unsent month-end summaries, each with a WhatsApp link (nothing is sent)
// npm run summaries -- --sent 12   -> after you pressed send in WhatsApp, marks summary 12 as sent
// Uses DATABASE_URL from .env (the owner role). The summaries hold customers' names: never paste them in a chat.
import { Pool } from "@neondatabase/serverless";
import { listUnsentSummaries, markSummarySent, whatsappLink } from "../src/process/summaries.ts";

if (!process.env.DATABASE_URL) console.log("DATABASE_URL is missing from .env");
else {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const q = (t: string, p?: unknown[]) => pool.query(t, p as any[]);
  try {
    const i = process.argv.indexOf("--sent");
    if (i > 0) {
      const seq = Number(process.argv[i + 1]);
      console.log(Number.isInteger(seq) ? `Summary ${seq}: ${await markSummarySent(q, seq)}` : "Usage: npm run summaries -- --sent <number>");
    } else {
      const list = await listUnsentSummaries(q);
      if (!list.length) console.log("No summaries waiting.");
      for (const s of list) {
        console.log(`\n#${s.seq}  ${s.shop}  (${s.key}, ${s.createdAt.slice(0, 10)})`);
        console.log(s.text);
        console.log(`Open in WhatsApp: ${whatsappLink(s.text)}`);
        console.log(`After sending: npm run summaries -- --sent ${s.seq}`);
      }
    }
  } finally {
    await pool.end();
  }
}

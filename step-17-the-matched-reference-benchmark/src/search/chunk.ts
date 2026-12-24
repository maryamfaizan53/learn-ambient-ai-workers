// Splits a document into passages of whole lines, about `max` characters each, keeping the
// line range so an answer can cite "lines 12 to 15". Blank lines end a passage early.
export type Passage = { lineFrom: number; lineTo: number; body: string };

export function chunk(text: string, max = 600): Passage[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: Passage[] = [];
  let buf: string[] = []; let from = 0;
  const flush = (to: number) => { const body = buf.join("\n").trim(); if (body) out.push({ lineFrom: from, lineTo: to, body }); buf = []; };
  lines.forEach((line, i) => {
    const n = i + 1;
    if (!line.trim()) { if (buf.length) flush(n - 1); return; }
    if (!buf.length) from = n;
    if (buf.length && buf.join("\n").length + line.length + 1 > max) { flush(n - 1); from = n; }
    buf.push(line.slice(0, max));
  });
  if (buf.length) flush(lines.length);
  return out;
}

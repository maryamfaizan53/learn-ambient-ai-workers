// Step 12: the text of a simple PDF, split into what a person sees and what they don't: invisible rendering mode (3 Tr),
// white ink, or letters under 2 points. It reads uncompressed text only. A compressed or encrypted PDF is "not readable",
// and the caller holds it for a person: a parser that guesses would be one more way in.
export const isPdf = (content: string) => /^\s*%PDF-/.test(content);

export function pdfText(content: string): { readable: boolean; visible: string; hidden: string } {
  const visible: string[] = [];
  const hidden: string[] = [];
  const readable = !/\/(?:FlateDecode|LZWDecode|DCTDecode|JBIG2Decode|JPXDecode|ASCII85Decode|ASCIIHexDecode|Encrypt|JavaScript|EmbeddedFile)\b/.test(content) && /\bBT\b/.test(content);
  for (const [, stream] of content.matchAll(/\bstream\r?\n([\s\S]*?)\bendstream\b/g)) {
    let mode = 0, size = 12, white = false;
    const saved: [number, number, boolean][] = [];
    const token = /(-?[\d.]+)\s+Tr\b|\/\S+\s+(-?[\d.]+)\s+Tf\b|([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg\b|([\d.]+)\s+g\b|\b(q|Q)\b|(\((?:\\[\s\S]|[^\\()])*\))\s*(?:Tj|'|")|\[((?:\((?:\\[\s\S]|[^\\()])*\)|[^\]])*)\]\s*TJ/g;
    for (const m of stream.matchAll(token)) {
      if (m[1] !== undefined) mode = Number(m[1]);
      else if (m[2] !== undefined) size = Math.abs(Number(m[2]));
      else if (m[3] !== undefined) white = [m[3], m[4], m[5]].every((v) => Number(v) >= 0.95);
      else if (m[6] !== undefined) white = Number(m[6]) >= 0.95;
      else if (m[7] === "q") saved.push([mode, size, white]);
      else if (m[7] === "Q") [mode, size, white] = saved.pop() ?? [0, 12, false];
      else {
        const text = m[8] !== undefined ? unescape(m[8]) : [...m[9].matchAll(/\((?:\\[\s\S]|[^\\()])*\)/g)].map((s) => unescape(s[0])).join("");
        (mode === 3 || mode === 7 || white || size < 2 ? hidden : visible).push(text);
      }
    }
  }
  return { readable, visible: visible.join("\n"), hidden: hidden.join("\n") };
}

const unescape = (s: string) => s.slice(1, -1).replace(/\\([0-7]{1,3}|[\s\S])/g, (_, c: string) => (/^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: "\n", r: "\r", t: "\t" })[c] ?? c));

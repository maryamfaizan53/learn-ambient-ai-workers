// Step 14: a workbook with nothing in it but cells. Used twice: by the job inside the sandbox, which writes the file, and by
// the Worker, which reads it back. The reader accepts only a file this writer would have made, byte for byte, so a formula,
// a macro, a link, a hidden sheet or a comment can't be in a workbook that passes. No package, no clock, no randomness:
// the same rows always give the same file.
export type Cell = string | number;
export type Sheet = { name: string; rows: Cell[][] };

const enc = new TextEncoder();
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006";
// eslint-disable-next-line no-control-regex
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, " ").replace(/\r/g, " ");
const esc = (s: string) => clean(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const column = (i: number): string => (i < 26 ? "" : column(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

const sheetXml = (s: Sheet) =>
  `${HEAD}<worksheet xmlns="${NS}"><sheetData>${s.rows
    .map((r, i) => `<row r="${i + 1}">${r.map((c, j) => { const at = `${column(j)}${i + 1}`, st = i === 0 ? ' s="1"' : typeof c === "number" ? ' s="2"' : ""; return typeof c === "number" ? `<c r="${at}"${st}><v>${c}</v></c>` : `<c r="${at}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`; }).join("")}</row>`)
    .join("")}</sheetData></worksheet>`;

const STYLES = `${HEAD}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="3" applyNumberFormat="1"/></cellXfs></styleSheet>`;

function files(sheets: Sheet[]): [string, string][] {
  const n = sheets.map((_, i) => i + 1);
  return [
    ["[Content_Types].xml", `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${n.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${HEAD}<Relationships xmlns="${PKG}/relationships">${n.map((i) => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join("")}<Relationship Id="rId${n.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ];
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const DATE = (1 << 5) | 1; // 1 January 1980: the file never says when it was made

/** A zip of the parts, stored without compression. */
export function writeXlsx(sheets: Sheet[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let at = 0;
  const header = (sig: number, more: (v: DataView) => void, size: number) => { const b = new Uint8Array(size), v = new DataView(b.buffer); v.setUint32(0, sig, true); more(v); return b; };
  const list = files(sheets);
  for (const [name, text] of list) {
    const n = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const common = (v: DataView, o: number) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, DATE, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, n.length, true); };
    parts.push(header(0x04034b50, (v) => common(v, 4), 30), n, data);
    central.push(header(0x02014b50, (v) => { v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, at, true); }, 46), n);
    at += 30 + n.length + data.length;
  }
  const size = central.reduce((s, b) => s + b.length, 0);
  const end = header(0x06054b50, (v) => { v.setUint16(8, list.length, true); v.setUint16(10, list.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); }, 22);
  const out = new Uint8Array(at + size + 22);
  let o = 0;
  for (const b of [...parts, ...central, end]) { out.set(b, o); o += b.length; }
  return out;
}

/** The sheets of a file this writer made. Anything else, however small the difference, is undefined. */
export function readXlsx(bytes: Uint8Array): Sheet[] | undefined {
  try {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const dec = new TextDecoder("utf-8", { fatal: true });
    const found = new Map<string, string>();
    for (let o = 0; v.getUint32(o, true) === 0x04034b50; ) {
      const size = v.getUint32(o + 18, true), n = v.getUint16(o + 26, true);
      found.set(dec.decode(bytes.subarray(o + 30, o + 30 + n)), dec.decode(bytes.subarray(o + 30 + n, o + 30 + n + size)));
      o += 30 + n + size;
    }
    const names = [...(found.get("xl/workbook.xml") ?? "").matchAll(/<sheet name="([^"]*)"/g)].map((m) => unesc(m[1]));
    const sheets = names.map((name, i): Sheet => ({
      name,
      rows: [...(found.get(`xl/worksheets/sheet${i + 1}.xml`) ?? "").matchAll(/<row r="\d+">(.*?)<\/row>/gs)].map((r) =>
        [...r[1].matchAll(/<c r="[A-Z]+\d+"(?: s="\d")?(?:><v>(-?[\d.]+)<\/v>| t="inlineStr"><is><t xml:space="preserve">([^<]*)<\/t><\/is>)<\/c>/g)].map((c) => (c[1] !== undefined ? Number(c[1]) : unesc(c[2])))),
    }));
    const again = writeXlsx(sheets);
    return sheets.length && again.length === bytes.length && again.every((b, i) => b === bytes[i]) ? sheets : undefined;
  } catch {
    return undefined;
  }
}

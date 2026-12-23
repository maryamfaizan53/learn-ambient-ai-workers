// D10 (step 28): a request body is never read past a limit. A declared size over the limit is refused at once;
// a streamed body is counted as it arrives and refused when it grows past the limit. Returns the request to
// use (rebuilt from the bytes read) or a 413 response.
export const MAX_BODY_BYTES = 256 * 1024; // the largest real body is an opening-balance CSV (100,000 characters)

export async function limitBody(req: Request, max = MAX_BODY_BYTES): Promise<Request | Response> {
  if (!req.body || req.method === "GET" || req.method === "HEAD") return req;
  const tooBig = () => new Response("request too large", { status: 413 });
  const declared = Number(req.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > max) return tooBig();
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return tooBig(); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { bytes.set(c, at); at += c.byteLength; }
  return new Request(req, { body: bytes });
}

// Step 14: the working folder. Its files are named by code, kept in the company's own part of the bucket for thirty days
// (my design call), and put back when a machine starts empty. Only named files are kept, never the machine.
import { COMPUTER_RULES } from "./rules.ts";

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const NAME = /^(in|out)\/[a-z0-9][a-z0-9-]{0,60}\.(csv|json|xlsx|txt|pdf)$/;
export const isFile = (month: string, name: string) => MONTH.test(month) && NAME.test(name);
/** A path inside the folder, or an error. There is no way to name one outside it. */
export function pathOf(month: string, name: string): string {
  if (!isFile(month, name)) throw new Error("that isn't a file in the working folder");
  return `/work/${month}/${name}`;
}

export type Saved = { name: string; bytes: Uint8Array };
export interface Folder {
  save(month: string, files: Saved[]): Promise<void>;
  load(month: string): Promise<Saved[]>;
  /** Deletes what is older than the rule allows. Returns how many files went. */
  purge(): Promise<number>;
}

/** The part of an R2 bucket this file uses. */
export interface Bucket {
  put(key: string, value: Uint8Array, o: { customMetadata: Record<string, string> }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  list(o: { prefix: string; include: ["customMetadata"]; cursor?: string }): Promise<{ objects: { key: string; customMetadata?: Record<string, string> }[]; truncated: boolean; cursor?: string }>;
  delete(keys: string[]): Promise<void>;
}
export const folderPrefix = (orgId: string) => {
  if (!/^[a-z0-9-]{3,64}$/.test(orgId)) throw new Error("no company");
  return `computer/${orgId}/`;
};

export function companyFolder(bucket: Bucket, orgId: string, now: () => string): Folder {
  const prefix = folderPrefix(orgId);
  const all = async (p: string) => {
    const out: { key: string; savedAt: string }[] = [];
    let cursor: string | undefined;
    do {
      const r = await bucket.list({ prefix: p, include: ["customMetadata"], ...(cursor ? { cursor } : {}) });
      out.push(...r.objects.map((o) => ({ key: o.key, savedAt: o.customMetadata?.savedAt ?? "" })));
      cursor = r.truncated ? r.cursor : undefined;
    } while (cursor);
    return out;
  };
  return {
    async save(month, files) {
      for (const f of files) {
        pathOf(month, f.name);
        await bucket.put(`${prefix}${month}/${f.name}`, f.bytes, { customMetadata: { savedAt: now() } });
      }
    },
    async load(month) {
      if (!MONTH.test(month)) throw new Error("that isn't a month");
      const out: Saved[] = [];
      for (const o of await all(`${prefix}${month}/`)) {
        const b = await bucket.get(o.key);
        const name = o.key.slice(`${prefix}${month}/`.length);
        if (b && isFile(month, name)) out.push({ name, bytes: new Uint8Array(await b.arrayBuffer()) });
      }
      return out;
    },
    async purge() {
      const limit = Date.parse(now()) - COMPUTER_RULES.keep_days * 86_400_000;
      const old = (await all(prefix)).filter((o) => !(Date.parse(o.savedAt) > limit)).map((o) => o.key);
      if (old.length) await bucket.delete(old);
      return old.length;
    },
  };
}

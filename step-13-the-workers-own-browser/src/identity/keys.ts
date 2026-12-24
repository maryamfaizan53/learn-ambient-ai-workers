// Step 10: the worker's keys, by reference. A key is a Worker secret named per company and service
// (KEY_SUNRISE_BAKERY__SOURCES). Records, prompts, logs and config carry the name; the value is read here only, and
// comes out only through reveal(), which scripts/check-architecture.sh allows in the two modules that call a service.
// Anything that prints, logs or serializes a Key gets its name.
// Step 13: "portal-..." is the company's own sign-in at a supplier's portal: {"user":"...","password":"..."}.
// Step 11: "actions" is the key to the two sandbox actions; "sources" can only read.
export type Service = "sources" | "actions" | "workers-ai" | "ai-gateway" | `portal-${string}`;

export const keyName = (orgId: string, service: Service) => `KEY_${orgId}__${service}`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");

export class Key {
  readonly ref: string;
  #value: string;
  constructor(ref: string, value: string) {
    this.ref = ref;
    this.#value = value;
  }
  /** Only at the moment of use, in the code that calls the service. */
  reveal(): string {
    return this.#value;
  }
  toString() {
    return `[key ${this.ref}]`;
  }
  toJSON() {
    return `[key ${this.ref}]`;
  }
  [Symbol.for("nodejs.util.inspect.custom")]() {
    return `[key ${this.ref}]`;
  }
}

export class NoKey extends Error {}

export type Vault = { key(p: { orgId: string; keyRefs: Record<string, string> }, service: Service): Key; has(p: { orgId: string; keyRefs: Record<string, string> }, service: Service): boolean };

/** The vault over the Worker's secrets. A principal can name only its own company's keys. */
export function vault(env: Record<string, unknown>): Vault {
  const find = (p: { orgId: string; keyRefs: Record<string, string> }, service: Service) => {
    const ref = p.keyRefs[service];
    if (!ref) throw new NoKey(`${p.orgId} has no key for ${service}`);
    if (ref !== keyName(p.orgId, service)) throw new NoKey(`${ref} is not ${p.orgId}'s key for ${service}`);
    const v = env[ref];
    if (typeof v !== "string" || !v) throw new NoKey(`${ref} is not in the vault`);
    return new Key(ref, v);
  };
  return {
    key: find,
    has: (p, s) => {
      try {
        return !!find(p, s);
      } catch {
        return false;
      }
    },
  };
}

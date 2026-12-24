// Step 39: Skills over MCP (SEP-2640, the io.modelcontextprotocol/skills extension) through the SDK's
// SkillsExtension. The server is built per request for one verified member, so this source is too: it lists
// the approved shared skills plus THIS shop's latest approved shop-rules, and nothing else. A draft, another
// shop's skill or an unknown URI is "not served". Results are marked private with no reuse (ttl 0), because
// the shop's skill depends on who is asking.
import { SkillsExtension, skillEntry, type SkillSource } from "@modelcontextprotocol/server/ext/skills";
import type { McpServer } from "@modelcontextprotocol/server";
import { SHARED_SKILLS, type SharedSkill } from "./shared.ts";
import { renderShopRules, SKILL_NAME, type ShopRules } from "./shop-rules.ts";

export const SKILL_PREFIX = "ledger-desk";
export const SHOP_RULES_URI = `skill://${SKILL_PREFIX}/shop/${SKILL_NAME}/SKILL.md`;

type Served = { path: string; files: Record<string, string> };

export function createLedgerSkillSource(opts: { shared?: SharedSkill[]; shopRules: () => Promise<ShopRules | undefined> }): SkillSource {
  const shared = (opts.shared ?? SHARED_SKILLS).filter((s) => s.approved !== null);
  async function served(): Promise<Served[]> {
    const out: Served[] = shared.map((s) => ({ path: `${SKILL_PREFIX}/${s.path}`, files: s.files }));
    const mine = await opts.shopRules();
    if (mine && mine.state === "approved") out.push({ path: `${SKILL_PREFIX}/shop/${SKILL_NAME}`, files: { "SKILL.md": renderShopRules(mine) } });
    return out;
  }
  const entries = async () => Promise.all((await served()).map(async (s) => ({ s, entry: await skillEntry(s.path, s.files) })));
  return {
    async list() { return { skills: (await entries()).map((e) => e.entry) }; },
    async get(uri) { return (await entries()).find((e) => e.entry.uri === uri)?.entry; },
    async read(uri) {
      for (const { s } of await entries()) {
        const root = `skill://${s.path}/`;
        if (uri.startsWith(root) && Object.hasOwn(s.files, uri.slice(root.length))) {
          const name = uri.slice(root.length);
          return { text: s.files[name]!, mimeType: name.endsWith(".md") ? "text/markdown" : "text/plain" };
        }
      }
      return undefined;
    },
  };
}

export function attachSkills(server: McpServer, source: SkillSource) {
  new SkillsExtension({ source, cacheHint: { ttlMs: 0, cacheScope: "private" } }).attach(server);
}

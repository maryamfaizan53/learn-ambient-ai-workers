# Skills over MCP (step 39)

Draft by the co-founder (16 Dec 2026), built to the founder's answers **"10.a"** (a shop's own skill holds its udhaar limit and the owner's rules) and **"11.a"** (only the owner may connect).

## What is served, to whom

| Skill | URI | Served when | Approved by |
| --- | --- | --- | --- |
| `using-ledger-desk` (shared) | `skill://ledger-desk/using-ledger-desk/SKILL.md` | **Yes**, from the next deploy: approved by the founder, 16 Dec 2026 ("1, haan") | The founder (a product guide, not a domain rule) |
| `business-or-personal` (shared) | `skill://ledger-desk/business-or-personal/SKILL.md` | **Not yet**: the founding partner approved the text (11 Dec); no qualified accountant has signed it, and that is an academy rail | A qualified accountant (CA, ACCA or ICMA) |
| `shop-rules` (per shop) | `skill://ledger-desk/shop/shop-rules/SKILL.md` | The shop's latest **approved** version, only to that shop | The shop's owner, in the app's own form; audited |

- Standard extension only: `io.modelcontextprotocol/skills` (SEP-2640) through the MCP SDK's `SkillsExtension`; no client-specific API. The server declares the extension and implements `skills/list`, `skills/get` and `resources/read` for skill files.
- The server is built per request for one verified member, so the skill source is too: it can only see the signed-in shop's rows (Neon, forced row-level security). Another shop's URI is "not served".
- **Caching:** the hint is set to `ttlMs: 0`, `cacheScope: "private"`. The SDK sends those fields on protocol 2026-07-28; on 2025-11-25 (what the SDK negotiates today) results carry no cache fields, so a client has nothing that would let it share them.
- **Approving shared skills:** the founder edits `approved` in `src/skills/shared.ts` and commits it; git records who and when. To change `business-or-personal`, edit `venture/skills/business-or-personal/SKILL.md` and run `npm run build:skills`.

## The shop's rules

- `set_shop_rules` (owner only) saves `{ udhaarLimit, rules[] }` as a new **draft** version. Rules with a phone, email or ID number are refused.
- `approve_shop_rules` (owner only) asks in the app's own form; on "yes" it re-reads the person's role from the database, approves, and writes `approval {what: skill, skill: shop-rules, version}` to the audit log.
- A newer draft never replaces the served version until it is approved.
- `show_shop_rules` (owner only, read-only; the founder's choice, 18 Dec 2026): returns the latest **approved** version as text, or "no approved rules yet". Added because in her test neither Claude nor ChatGPT read skills over the extension.
- **Honest limit:** the udhaar limit is guidance the skill gives the AI app (warn the owner, the owner decides). The door does not enforce it. Making it a control would be a KSoR rule the expert approves.

## Who may connect

- `connect_rules` (migration 018): no row means **owner only**. The owner can allow staff with `PUT /api/v1/connect-rules {"roles":["owner","staff"]}` (audited); the owner can never be removed.
- Checked on every `/mcp` request right after the tenant module, so a role that isn't allowed reaches no tool, skill or screen.

## Not done yet (honest)

- Which AI apps load skills from a server: checked by the founder on 18 Dec 2026 on staging; neither Claude nor ChatGPT showed it (step 39 `NOTES.md`, with screenshots).
- Migration 018 must run on dev and production (`npm run migrate`) before this code is deployed.
- `business-or-personal` stays a draft until a qualified accountant signs it.

Sources: [SEP-2640 Skills Extension](https://modelcontextprotocol.io/seps/2640-skills-extension), [MCP extensions overview](https://modelcontextprotocol.io/extensions/overview).

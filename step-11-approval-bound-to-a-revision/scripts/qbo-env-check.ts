// Step 45: check the shape of the three QuickBooks sandbox values in .env WITHOUT printing the token.
// Shows only the token's length and first 4 characters, and flags the usual copy mistakes.
export type EnvCheck = { ok: boolean; lines: string[] };

export function checkQboEnv(env: Record<string, string | undefined>): EnvCheck {
  const lines: string[] = [];
  let ok = true;
  const bad = (m: string) => { ok = false; lines.push(`FIX   ${m}`); };
  const token = env.QBO_SANDBOX_TOKEN ?? "", realm = env.QBO_SANDBOX_REALM ?? "", item = env.QBO_SANDBOX_ITEM ?? "";
  if (!token) bad("QBO_SANDBOX_TOKEN is empty or missing");
  else {
    lines.push(`info  token: ${token.length} characters${token.length >= 40 ? `, starts with "${token.slice(0, 4)}"` : ""}`);
    if (/\s/.test(token)) bad("the token has a space or line break in it (copy it again, one line)");
    if (/["'`]/.test(token)) bad("the token has quote marks; write it without quotes");
    if (/,$/.test(token)) bad("the token ends with a comma; remove it");
    if (token.length < 100) bad("the token looks too short for an Intuit access token; copy the whole Access token");
  }
  if (!/^\d{6,25}$/.test(realm)) bad("QBO_SANDBOX_REALM should be digits only (the sandbox company's Realm ID)");
  else lines.push(`info  realm: ${realm.length} digits`);
  if (!/^\d{1,10}$/.test(item)) bad("QBO_SANDBOX_ITEM should be a number (an item's Id), not a name");
  else lines.push(`info  item id: ${item}`);
  return { ok, lines };
}

// --database <name>: another database on the same Neon branch, so a second evidence run starts empty and the first run's
// rows stay where they are. Only the name at the end of DATABASE_URL changes; the address is never printed.
export function onDatabase(url: string, argv: string[]): string {
  const i = argv.indexOf("--database");
  if (i < 0) return url;
  const name = argv[i + 1] ?? "";
  if (!/^[a-z][a-z0-9_]{0,62}$/.test(name)) throw new Error("--database <name>: small letters, digits and underscores");
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
}

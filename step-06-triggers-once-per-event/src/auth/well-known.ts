// Step 40: where an AI app looks for our OAuth settings. Better Auth answers the protected-resource paths and
// /.well-known/oauth-authorization-server/api/auth (RFC 8414, issuer with a path) itself. Some clients also try the
// root forms, or OpenID's: those are mapped here to Better Auth's own copies under /api/auth/.well-known/.
const ALIASES: Record<string, string> = {
  "/.well-known/oauth-authorization-server": "/api/auth/.well-known/oauth-authorization-server",
  "/.well-known/openid-configuration": "/api/auth/.well-known/openid-configuration",
  "/.well-known/openid-configuration/api/auth": "/api/auth/.well-known/openid-configuration",
};

/** The path Better Auth should answer for a discovery request, or null when it isn't one of ours. */
export function discoveryPath(pathname: string): string | null {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (ALIASES[p]) return ALIASES[p];
  if (p === "/.well-known/oauth-protected-resource" || p === "/.well-known/oauth-protected-resource/mcp") return p;
  if (p === "/.well-known/oauth-authorization-server/api/auth") return p;
  return null;
}

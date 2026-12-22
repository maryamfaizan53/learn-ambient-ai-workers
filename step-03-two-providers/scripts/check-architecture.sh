#!/usr/bin/env bash
# Architecture check: only the model port (src/models/) talks to a model.
# Fails if any file in src/, scripts/ or sources/ outside src/models/:
#   - imports a model client or a provider SDK, in any spelling;
#   - calls a model provider's URL (Groq, OpenAI, Anthropic, AI Gateway, Workers AI REST, Google) or the AI binding;
#   - writes the outbound request log (only the port does);
#   - names a provider key (GROQ_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY), which step 3 removed: keys live in
#     AI Gateway, never in the Worker.
# The Worker's config (wrangler.jsonc) may not bind AI or name a provider key either.
# Tests may use pi-ai's faux provider, which never leaves the machine, so test/ is not scanned.
set -u
cd "$(dirname "$0")/.."

# A model client named in any spelling: `from "x"`, `from 'x'`, `import "x"`, `import("x")`, `require("x")`.
MODULES='@earendil-works/pi-ai(/[^"'"'"'`]*)?|@openai/agents[^"'"'"'`]*|openai(/[^"'"'"'`]*)?|@anthropic-ai/[^"'"'"'`]*|@ai-sdk/[^"'"'"'`]*|ai|workers-ai-provider|groq-sdk|@google/genai|@cloudflare/ai[^"'"'"'`]*'
CLIENTS="(from|import|require)[[:space:]]*\(?[[:space:]]*[\"'\`]($MODULES)[\"'\`]"
PROVIDERS='api\.groq\.com|api\.openai\.com|api\.anthropic\.com|gateway\.ai\.cloudflare\.com|api\.cloudflare\.com/client/v4/accounts/[^"'"'"'`]*/ai/|generativelanguage\.googleapis\.com|\bAI\.run\(|\benv\.AI\b'
KEYS='GROQ_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY'
LOG_WRITES='INSERT[[:space:]]+INTO[[:space:]]+outbound_requests|UPDATE[[:space:]]+outbound_requests'

scan() { grep -rnE --include='*.ts' --include='*.tsx' --include='*.mjs' --include='*.js' "$1" src scripts sources 2>/dev/null | grep -v '^src/models/' | grep -v '^sources/node_modules/' || true; }

hits=$(scan "$CLIENTS|$PROVIDERS|$KEYS|$LOG_WRITES")
config=$(grep -nE "\"ai\"[[:space:]]*:|$KEYS" wrangler.jsonc sources/wrangler.jsonc 2>/dev/null || true)

if [ -n "$hits$config" ]; then
  echo "Architecture check FAILED: a model client, provider call, provider key or outbound-log write outside src/models/:"
  [ -n "$hits" ] && echo "$hits"
  [ -n "$config" ] && echo "$config"
  exit 1
fi
echo "Architecture check passed: only src/models/ talks to a model."

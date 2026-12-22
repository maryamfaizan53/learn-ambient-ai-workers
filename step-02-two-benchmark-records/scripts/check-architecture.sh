#!/usr/bin/env bash
# Architecture check: only the model port (src/models/) talks to a model.
# Fails if any file in src/ or scripts/ outside src/models/ imports a model client or calls a model provider.
# Tests may use pi-ai's faux provider, which never leaves the machine, so test/ is not scanned.
set -u
cd "$(dirname "$0")/.."

# A model client named in any spelling: `from "x"`, `from 'x'`, `import "x"`, `import("x")`, `require("x")`.
MODULES='@earendil-works/pi-ai(/[^"'"'"'`]*)?|@openai/agents[^"'"'"'`]*|openai|@anthropic-ai/[^"'"'"'`]*|@ai-sdk/[^"'"'"'`]*|ai|workers-ai-provider|groq-sdk'
CLIENTS="(from|import|require)[[:space:]]*\(?[[:space:]]*[\"'\`]($MODULES)[\"'\`]"
PROVIDERS='api\.groq\.com|api\.openai\.com|api\.anthropic\.com|gateway\.ai\.cloudflare\.com|generativelanguage\.googleapis\.com|\bAI\.run\('

hits=$(grep -rnE --include='*.ts' --include='*.tsx' --include='*.mjs' --include='*.js' "$CLIENTS|$PROVIDERS" src scripts \
  | grep -v '^src/models/' || true)

if [ -n "$hits" ]; then
  echo "Architecture check FAILED: a model client or provider call outside src/models/:"
  echo "$hits"
  exit 1
fi
echo "Architecture check passed: only src/models/ talks to a model."

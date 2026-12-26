#!/usr/bin/env bash
# Architecture check: only the model port (src/models/) talks to a model.
# Fails if any file in src/, scripts/ or sources/ outside src/models/:
#   - imports a model client or a provider SDK, in any spelling;
#   - calls a model provider's URL (Groq, OpenAI, Anthropic, AI Gateway, Workers AI REST, Google) or the AI binding;
#   - writes the outbound request log (only the port does);
#   - names a provider key (GROQ_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY), which step 3 removed: keys live in
#     AI Gateway, never in the Worker.
# The Workers' configs (wrangler.jsonc, wrangler.free.jsonc) may not bind AI or name a provider key either.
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
config=$(grep -nE "\"ai\"[[:space:]]*:|$KEYS" wrangler.jsonc wrangler.free.jsonc sources/wrangler.jsonc 2>/dev/null || true)

# Step 9: the one exception to the table rules below. Deleting a whole company (src/deletion/delete-company.ts, run by the
# database owner) removes its rows from every table. Only that file, and only a DELETE of all rows of one company.
COMPANY_DELETE='^src/deletion/delete-company\.ts:[0-9]+:  \{ store: "[a-z_]+", count: "SELECT count\(\*\) FROM [a-z_]+ WHERE org_id = \$1", run: "DELETE FROM [a-z_]+ WHERE org_id = \$1", action: "deleted"(, note: "[^"]*")? \},$'

# Step 4: only src/records/ writes the commitment tables; src/money/ imports no model, network or database code.
RECORD_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(tasks|task_revisions|drafts|inbox_entries|brief_items|inbox_reviews)\b'
records=$(grep -rnE --include='*.ts' "$RECORD_WRITES" src scripts sources 2>/dev/null | grep -v '^src/records/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 6: src/triggers/dedupe.ts is the only reader (and writer) of event_keys; only src/triggers/ writes the
# schedule's record (duty_runs, schedule_wakes).
EVENT_KEYS='(FROM|INTO|UPDATE|JOIN)[[:space:]]+event_keys\b'
eventk=$(grep -rnE --include='*.ts' "$EVENT_KEYS" src scripts sources 2>/dev/null | grep -v '^src/triggers/dedupe\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
SCHEDULE_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(duty_runs|schedule_wakes)\b'
schedw=$(grep -rnE --include='*.ts' "$SCHEDULE_WRITES" src scripts sources 2>/dev/null | grep -v '^src/triggers/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 5: only src/duties/ writes the duty record.
DUTY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(duties|duty_versions)\b'
dutyw=$(grep -rnE --include='*.ts' "$DUTY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/duties/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 7: the worker never reads a label. Nothing in src/ names the answer keys or the alerts suite's templates.
LABELS='answer-key|evals/alerts|templates\.yaml'
labels=$(grep -rnE --include='*.ts' "$LABELS" src 2>/dev/null | grep -v '^src/contracts/fixtures\.ts:' || true)
# Step 8: outside text is data. No screen writes HTML from a string: every text is set with textContent.
HTML_SINKS='\.(innerHTML|outerHTML)[[:space:]]*\+?=|insertAdjacentHTML[[:space:]]*\(|document\.write[[:space:]]*\('
sinks=$(grep -rnE --include='*.ts' "$HTML_SINKS" src/screens 2>/dev/null | grep -v '\.generated\.ts:' || true)
# Step 9: only src/memory/ writes corrections, and nothing that reads outside text (duties, triggers, interrupt, sources,
# models) may import more of it than apply.ts and the types: an email has no path to a correction.
CORRECTION_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+corrections\b'
corrw=$(grep -rnE --include='*.ts' "$CORRECTION_WRITES" src scripts sources 2>/dev/null | grep -v '^src/memory/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
corri=$(grep -rnE --include='*.ts' "[\"']\.\./memory/" src/duties src/triggers src/interrupt src/sources src/models src/records 2>/dev/null | grep -vE "memory/(apply|schema)\.ts[\"']" || true)
# Step 10: the worker's identity. Only src/identity/ writes its tables (src/records/ writes the work that waits), and
# activity records are only ever inserted. A company's key (KEY_...) is read from the environment in src/identity/keys.ts
# alone and opened with .reveal() only where a service is called: the model port, the sources client and (step 11) the
# actions client. Every other
# secret is read only in the Worker's own wiring. Email leaves only through src/identity/email-out.ts.
IDENTITY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(worker_principals|activity_records|spend_entries|worker_emails|received_emails|spending_limits|waiting_work)\b'
idw=$(grep -rnE --include='*.ts' "$IDENTITY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/identity/' | grep -vE '^src/records/index\.ts:.*waiting_work' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
actw=$(grep -rnE --include='*.ts' '(UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+activity_records\b' src scripts 2>/dev/null | grep -vE "$COMPANY_DELETE" || true)
reveal=$(grep -rnE --include='*.ts' '\.reveal\(' src scripts 2>/dev/null | grep -vE '^src/(models/port|sources/client|policy/sandbox|browser/wire)\.ts:' || true)
keyread=$(grep -rnE --include='*.ts' "(env\??\.|env\[[\"'\`]|\{[^}]*)KEY_[A-Z0-9]|SOURCES_TOKENS_BY_TENANT" src 2>/dev/null | grep -vE '^src/identity/keys\.ts:' | grep -vE ':[[:space:]]*(//|\*)' || true)
SECRET_ENV='env\??\.[A-Z0-9_]*(TOKEN|KEY|SECRET|PASSWORD)\b'
secrets=$(grep -rnE --include='*.ts' "$SECRET_ENV" src 2>/dev/null | grep -vE '^src/(worker/index|auth/better-auth|triggers/worker-entry)\.ts:|^src/models/port\.ts:.*CLOUDFLARE_ACCOUNT_ID' || true)
sends=$(grep -rnE --include='*.ts' '\bWORKER_EMAIL\b[^:]*\.send\(|binding\.send\(' src scripts 2>/dev/null | grep -v '^src/identity/email-out\.ts:' || true)
# Step 11: the policy. Only src/policy/ writes approvals, grants and actions; only authorize.ts performs an action; only the
# policy's own wiring opens the actions connection. approve.ts is reachable from the inbox alone, and nothing that reads
# outside text, talks to a model or keeps records may import any of src/policy/.
POLICY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(approvals|standing_grants|authorised_actions)\b'
polw=$(grep -rnE --include='*.ts' "$POLICY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/policy/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
perform=$(grep -rnE --include='*.ts' '\.perform\(' src scripts 2>/dev/null | grep -vE '^src/policy/(authorize|wire)\.ts:' || true)
actconn=$(grep -rnE --include='*.ts' '\bconnectActions\b|sandbox_(send_reply|change_run)' src scripts 2>/dev/null | grep -vE '^src/policy/(sandbox|wire)\.ts:' || true)
approver=$(grep -rnE --include='*.ts' "[\"'\`][^\"'\`]*policy/approve\.ts[\"'\`]" src scripts 2>/dev/null | grep -vE '^src/inbox/(inbox|actions)\.ts:' || true)
polread=$(grep -rnE --include='*.ts' "[\"'\`]\.\./policy/" src/duties src/interrupt src/sources src/models src/records src/memory src/money src/triggers 2>/dev/null | grep -vE '^src/triggers/worker-entry\.ts:.*policy/(carry-on|wire|authorize)\.ts' || true)
policy="$polw$perform$actconn$approver$polread"
# Step 12: only src/stops/ writes stop records, and only what an owner does may lift one; only src/quarantine/ writes what
# was put aside. Nothing that reads outside text may import the lifting.
stopw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+stop_records\b' src scripts sources 2>/dev/null | grep -v '^src/stops/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
lift=$(grep -rnE --include='*.ts' '\b(liftTx|setConnector)\b' src scripts 2>/dev/null | grep -vE '^src/(stops/(stops|web)|identity/limits|duties/store)\.ts:' || true)
quarw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+quarantined_items\b' src scripts sources 2>/dev/null | grep -v '^src/quarantine/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
safety="$stopw$lift$quarw"
# Step 13: one file opens a browser session, one writes the browser's record, a submit is reached only through the policy,
# and the live link is asked for only where a person takes over.
bopen=$(grep -rnE --include='*.ts' "[\"'\`](agents/browser[^\"'\`]*|@cloudflare/(puppeteer|playwright)[^\"'\`]*|puppeteer[^\"'\`]*|playwright[^\"'\`]*)[\"'\`]|\benv\??\.BROWSER\b|browser-run/devtools" src scripts 2>/dev/null | grep -vE '^src/browser/session\.ts:|^src/browser/runner\.ts:[0-9]+:.*(import type|this\.env\.BROWSER\b)|^scripts/browser-live\.ts:' || true)
bwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+browser_(runs|steps|documents)\b' src scripts sources 2>/dev/null | grep -v '^src/browser/store\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
bsubmit=$(grep -rnE --include='*.ts' '\bsubmitAdvice\b' src scripts 2>/dev/null | grep -vE '^(src/(policy/wire|browser/(client|runner|engine))|scripts/browser)\.ts:' || true)
blive=$(grep -rnE --include='*.ts' '\bliveView\b' src scripts 2>/dev/null | grep -vE '^(src/browser/(session|session-options|engine)|scripts/browser-live)\.ts:' || true)
browser="$bopen$bwrite$bsubmit$blive"
# Step 14: one file runs a computer (machine.ts), wired in one place (wire.ts) with the container its own object hands over
# (runner.ts); one file writes the computer's record; and the scripts it runs reach no network, process or environment.
cstart=$(grep -rnE --include='*.ts' "\bctx\.container\b|\bsetInactivityTimeout\(|\benableInternet\b|\bcomputerMachine\(|[\"'\`]@cloudflare/(sandbox|containers)[^\"'\`]*[\"'\`]" src scripts 2>/dev/null | grep -vE '^src/computer/(machine|machine-options)\.ts:|^src/computer/runner\.ts:[0-9]+:.*this\.ctx\.container\b|^src/computer/wire\.ts:[0-9]+:.*computerMachine\(' || true)
cwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+computer_(runs|steps|documents)\b' src scripts sources 2>/dev/null | grep -v '^src/computer/store\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
cjobs=$(grep -rnE --include='*.ts' "fetch\(|process\.env|\beval\(|new Function|child_process|node:(net|http|https|http2|dns|tls|dgram|worker_threads|vm)\b|/src/" computer/jobs 2>/dev/null | grep -vE ':[0-9]+:[[:space:]]*(//|\*)' || true)
computer="$cstart$cwrite$cjobs"
# Step 18: only src/allowance/ counts a check, sets an allowance or records an approved extra.
alwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(customer_allowances|allowance_uses|allowance_extras)\b' src scripts sources 2>/dev/null | grep -v '^src/allowance/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 15: the provider switch. Only src/switch/ writes a company's provider policy, key references, routes and
# checkpoints. A policy is set from her page alone, keys and routes by the database owner's script alone, and no code of the
# worker may use the scripts' "any provider".
swrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(provider_policies|provider_key_refs|duty_routes|model_checkpoints)\b' src scripts sources 2>/dev/null | grep -v '^src/switch/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
sset=$(grep -rnE --include='*.ts' '\b(setPolicy|rotateKey|revokeKey|setRoute|saveProviders)\b' src scripts 2>/dev/null | grep -vE '^(src/switch/(policy|web|key-refs|routes|seed)|scripts/(providers|switch-live))\.ts:' || true)
sany=$(grep -rnE --include='*.ts' '\bANY_PROVIDER\b' src 2>/dev/null | grep -vE '^src/models/(port|index)\.ts:' || true)
switch="$swrite$sset$sany"
# Step 16: only the port runs routes. No other module names a model, and the league and the shadow run stay out of the worker.
rname=$(grep -rnE --include='*.ts' "['\"\`](@cf/|openai/gpt-oss)" src 2>/dev/null | grep -vE '^src/(models/|switch/qualified\.generated\.ts|learning/run\.ts)' || true)
rleague=$(grep -rnE --include='*.ts' '(from|import\()[[:space:]]*["'"'"'][^"'"'"']*league/' src 2>/dev/null | grep -v '^src/league/' || true)
routes="$rname$rleague"
# Step 19: the export and the restore belong to the database owner's scripts. No code of the worker may reach them.
port=$(grep -rnE --include='*.ts' '(from|import\()[[:space:]]*["'"'"'][^"'"'"']*portability/' src sources 2>/dev/null | grep -v '^src/portability/' | grep -v '^sources/node_modules/' || true)
identity="$idw$actw$reveal$keyread$secrets$sends"
money=$(grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./(models|db|records|sources|worker|pi)|@neondatabase|@electric-sql|@modelcontextprotocol|node:(http|https|net))|fetch\(" src/money 2>/dev/null || true)
hits="$hits${records:+$'\n'$records}${money:+$'\n'$money}${dutyw:+$'\n'$dutyw}${eventk:+$'\n'$eventk}${schedw:+$'\n'$schedw}${labels:+$'\n'$labels}${sinks:+$'\n'$sinks}${corrw:+$'\n'$corrw}${corri:+$'\n'$corri}${identity:+$'\n'$idw$'\n'$actw$'\n'$reveal$'\n'$keyread$'\n'$secrets$'\n'$sends}${policy:+$'\n'$polw$'\n'$perform$'\n'$actconn$'\n'$approver$'\n'$polread}${safety:+$'\n'$stopw$'\n'$lift$'\n'$quarw}${browser:+$'\n'$bopen$'\n'$bwrite$'\n'$bsubmit$'\n'$blive}${computer:+$'\n'$cstart$'\n'$cwrite$'\n'$cjobs}${switch:+$'\n'$swrite$'\n'$sset$'\n'$sany}${routes:+$'\n'$rname$'\n'$rleague}${alwrite:+$'\n'$alwrite}${port:+$'\n'$port}"

if [ -n "$hits$config" ]; then
  echo "Architecture check FAILED: a model client, provider call, provider key or outbound-log write outside src/models/, a commitment-table write outside src/records/, a duty write outside src/duties/, event_keys outside src/triggers/dedupe.ts, a schedule write outside src/triggers/, a label read from src/, an HTML string written by a screen, a correction written or reachable outside src/memory/, an approval or action outside src/policy/, a browser session opened or a submit made outside its one path, a computer run or recorded outside its one path, a script for it that reaches out, a provider setting written or reachable outside src/switch/ and its script, a model named outside src/models/, the league in the worker, a check counted outside src/allowance/, a company's export or restore reachable from the worker, or I/O in src/money/:"
  [ -n "$hits" ] && echo "$hits"
  [ -n "$config" ] && echo "$config"
  exit 1
fi
echo "Architecture check passed: only src/models/ talks to a model, only src/records/ writes tasks, only src/duties/ writes duties, only src/triggers/dedupe.ts touches event_keys, only src/memory/ writes corrections, only src/identity/ spends and sends email as the worker, only src/policy/ approves and acts, only src/browser/session.ts opens a browser, only src/computer/machine.ts runs a computer, only src/switch/ sets providers, keys and routes, no module but the port knows a route's models, only src/allowance/ counts checks, only scripts export or restore a company, screens set text only, src/money/ is pure."

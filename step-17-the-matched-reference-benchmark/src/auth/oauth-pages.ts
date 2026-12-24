// Step 40: the three small pages an AI app (Claude, ChatGPT) sends a shop owner to when they connect Ledger Desk.
// /sign-in    -> email and password (the same account as the web app); Better Auth then continues the OAuth request.
// /choose-shop -> only for a person in two or more shops: pick which shop's books this connection may use.
// /consent    -> says in plain words what the AI app may do, with Allow and Deny.
// No page reads or writes the books. Each sends the signed OAuth request (oauth_query) back to Better Auth, which checks
// its signature, so a page can't change what was asked for. Text from the request is shown with textContent only.

const STYLE = `body{font-family:system-ui,sans-serif;max-width:26rem;margin:3rem auto;padding:0 1rem;color:#1d1d1f}
h1{font-size:1.3rem}label{display:block;margin:.8rem 0 .2rem}input{width:100%;padding:.5rem;font-size:1rem;box-sizing:border-box}
button{margin-top:1rem;padding:.6rem 1rem;font-size:1rem;margin-right:.5rem}ul{padding-left:1.2rem}.err{color:#b00020;min-height:1.2rem}
.muted{color:#555;font-size:.9rem}`;

// The signed part of the page's query, rebuilt the same way Better Auth's own client does (sig + the signed names).
const SIGNED_QUERY_JS = `function signedQuery(){const p=new URLSearchParams(location.search);if(!p.has("sig"))return"";
const names=new Set(p.getAll("ba_param"));const out=new URLSearchParams();
for(const [k,v] of p.entries()){if(k==="sig"||k==="ba_param"||names.has(k))out.append(k,v);}return out.toString();}
async function post(path,body){const r=await fetch(path,{method:"POST",credentials:"include",
headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({...body,oauth_query:signedQuery()})});
const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||j.error_description||j.error||"Something went wrong");return j;}
function go(j){if(j&&j.url){location.href=j.url;return true}return false}
function fail(e){document.getElementById("err").textContent=e.message}`;

function page(title: string, body: string, script: string): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} - Ledger Desk</title><style>${STYLE}</style></head><body>${body}<p id="err" class="err" role="alert"></p>
<script>${SIGNED_QUERY_JS}
${script}</script></body></html>`;
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-frame-options": "DENY", // never inside another site's frame (clickjacking on the Allow button)
      "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "referrer-policy": "no-referrer",
    },
  });
}

export function signInPage(): Response {
  return page("Sign in", `<h1>Sign in to Ledger Desk</h1>
<p class="muted">An AI app wants to connect to your shop's books. Sign in with your Ledger Desk account.</p>
<form id="f"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required>
<label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button></form>`,
    `document.getElementById("f").addEventListener("submit",async(e)=>{e.preventDefault();
try{const j=await post("/api/auth/sign-in/email",{email:document.getElementById("email").value,password:document.getElementById("password").value});
if(!go(j))throw new Error("Signed in, but the connection did not continue. Start again from the AI app.");}catch(err){fail(err)}});`);
}

export function chooseShopPage(): Response {
  return page("Choose a shop", `<h1>Which shop?</h1>
<p class="muted">You belong to more than one shop. This connection will use one shop's books only.</p>
<ul id="shops"></ul>`,
    `(async()=>{try{const r=await fetch("/api/auth/organization/list",{credentials:"include"});const orgs=await r.json();
const ul=document.getElementById("shops");for(const o of orgs){const li=document.createElement("li");const b=document.createElement("button");
b.textContent=o.name;b.addEventListener("click",async()=>{try{
await fetch("/api/auth/organization/set-active",{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify({organizationId:o.id})});
go(await post("/api/auth/oauth2/continue",{postLogin:true}));}catch(err){fail(err)}});li.appendChild(b);ul.appendChild(li);}}catch(err){fail(err)}})();`);
}

export function consentPage(): Response {
  return page("Allow access", `<h1>Allow this AI app to use Ledger Desk?</h1>
<p>App: <strong id="client"></strong></p>
<p>If you allow it, the app can, for the shop you are signed in to:</p>
<ul><li>read your udhaar balances, the daily list and the dashboard;</li>
<li>propose new udhaar entries, which are saved only after you confirm each one.</li></ul>
<p class="muted">It can't delete entries or move money. Your shop's own rules on who may connect still apply. You can remove the connection in the AI app at any time.</p>
<button id="allow">Allow</button><button id="deny">Deny</button>`,
    `const p=new URLSearchParams(location.search);document.getElementById("client").textContent=p.get("client_id")||"unknown app";
async function answer(accept){try{if(!go(await post("/api/auth/oauth2/consent",{accept})))throw new Error("Start again from the AI app.");}catch(err){fail(err)}}
document.getElementById("allow").addEventListener("click",()=>answer(true));
document.getElementById("deny").addEventListener("click",()=>answer(false));`);
}

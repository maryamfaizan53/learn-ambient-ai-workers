# Step 08 prompts

## Work items 2 and 3: the inbox suite, the work list, the item view and the actions

```text
Copy step 7 into step-08-the-inbox-in-the-chat by the copy rules. Write the inbox suite first: role views for the
owner, the accountant and a viewer, a pause that stops the next event from creating a task, a disconnect, an invoice
with markup in its text, and a WhatsApp alert carrying a figure, which must fail. Then the work list per person
(running, waiting, done, blocked) and the item view (sources, draft, one decision, history), read from Neon with no
state of its own. Edit, narrow, pause and disconnect go through the same checks as from anywhere else, as the person
who clicked. Serve it as an MCP App with standard APIs only, and as a web view. Treat every source text as untrusted.
Time each review from opening to deciding. Leave what an item shows first, what WhatsApp carries and what each role
sees to my design call: until I decide, use a safe default. Nothing is paid, sent or deployed.
```

Claude drafted this brief from the step's work items after I said "step 3 start kro ... step 19 tak jitna bhi kaam hai sub complete kro" (22 Dec).

## The two screenshots (26 December 2026)

```text
Show the inbox inside Claude and ChatGPT at one made-up moment, 08:35 on 3 March 2027: a separate Worker and a separate,
empty database, the bakery's own data only, no model, no schedule and no way to pay or send. The setup refuses any other
Worker or database and never prints a secret. I run every command myself.
```

Claude drafted this brief from the step's submission checklist. I said "haan krdo" to building it and "han" to the empty Neon database `inbox_demo` and the deploy commands (26 December). The steps are in `docs/inbox-demo.md`.

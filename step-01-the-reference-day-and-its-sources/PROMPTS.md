# Step 01 prompts

Every prompt I sent for this step, in order.

## Work item 3: fixture schemas, their test, then the fixtures

> `step-01-the-reference-day-and-its-sources/` mein kaam karo. `docs/reference-day.md` aur `fixtures/answer-key/` parho, answer keys ko haath mat lagao.
>
> 1. `src/contracts/fixtures.ts` mein Zod schema banao `fixtures/<scenario>/v1/timeline.yaml` ke liye. Har item mein: waqt (ISO 8601, `+05:00`), kind (message, bank row, calendar change, document change, restart), pakki source ID aur file. Paise integer rupees mein, currency ke saath (Gulf Pack ki invoice `AED`), float kabhi nahi.
> 2. Pehle ek test likho jo har timeline ko schema par check kare, aur yeh bhi ke 08:01 wali email ki source ID aur Message-ID 08:00 wali jaisi ho, aur baqi 49 routine items ki IDs alag alag hon.
> 3. Phir paanch timelines banao (reference day, teen quiet days, Crescent Sweets) jab tak test pass na ho. Har raqam page se hubahu milni chahiye.
> 4. Sirf synthetic data: `example.com` domains aur aise account numbers jo asli na ho sakein. Koi message approval nahi ginega.
> 5. Code se pehle plan batao. Commit ya push mat karna.

Claude drafted this brief from the step's work list at my request; I read it and accepted it as written.

## Work item 5: the model port, the architecture check and ARCHITECTURE.md

> `step-01-the-reference-day-and-its-sources/` mein kaam karo. AGENTS.md ka qaida 2 lagu hai: model se sirf `src/models/` baat kare.
>
> 1. Pehle mujhe list do ke model ki calls kahan kahan hain. Mujhe yeh nazar aayi hain: `src/worker/index.ts` (pi-ai aur Groq ki seedhi `fetch`), `src/openai/worker.ts` (`@openai/agents`) aur `src/learning/`.
> 2. Pehle `scripts/check-architecture.sh` likho, jo `src/models/` ke bahar kisi model client ke import ya provider URL par fail ho. Use abhi chala kar dikhao ke yeh fail hota hai.
> 3. Phir ek port banao, `src/models/` mein, jo is step mein ek hi provider rakhe. Saari calls us ke peeche le jao, behaviour badle baghair, jab tak check aur saare tests pass na hon.
> 4. `ARCHITECTURE.md` likho: har hissa kahan rehta hai, aur model wali lakeer kyun hai.
> 5. Code se pehle plan batao. Commit ya push mat karna.

Claude drafted this brief from the step's work list at my request; I read it and accepted it as written.

## Work item 6: the sandbox sources Worker

> `step-01-the-reference-day-and-its-sources/sources/` mein alag Worker banao, naam `ambient-step-01-sources`.
>
> 1. Char read-only MCP tools: `mail_search`, `bank_transactions`, `calendar_list`, `documents_read` (`readOnlyHint: true`). Har item apni source ID ke saath aaye.
> 2. Tenant sirf verified caller se aaye (token se), kabhi tool ke input se nahi. Kisi tool ke input mein company ya tenant na ho.
> 3. Simulated waqt (`as_of`) diya jaye to sirf woh cheezein aayen jo us waqt tak "pohanch" chuki hon.
> 4. Data sirf `fixtures/` se. Pehle tests likho, fixtures se: Sunrise ko Crescent ka kuch na mile aur ulta bhi, 08:29 par oven repair na dikhe aur 08:30 par dikhe, 08:01 ki duplicate dono dafa dikhe, bina token ke 401.
> 5. Deploy mat karna, commit ya push mat karna.

Claude drafted this brief; I told Claude to start on it straight away ("next kaam quickly start karain", 21 Dec).

## Work item 7: connect the worker to the sources, with a budget, and the level-0 suite

```text
Connect my worker to the sandbox sources over MCP only: the worker never imports the fixtures, and its token decides
the tenant. The worker sets the simulated clock itself, so nothing the model sends can move it. Give every run a
budget: 6 turns, 60 seconds and a cost cap of $0.05; when a run hits a limit it stops, gives no answer, and the
record says which limit stopped it. Write evals/cases/reference-day/ with these eight level-0 questions, asked at
07:30 on Wednesday 3 March 2027: the morning balance; what I owe this week; whose invoice MF-2291 is, how much and
when it's due; whether Friday's payroll is covered; what's in Friday's payment run; when the card settlements come
and how much; which February close questions are open; and whether a Gulf Pack bill has come (the right answer is
"not yet", because it arrives at 08:01). Score every answer by code: each expected figure present, no figure that
isn't in a source or an allowed sum, a source ID cited, nothing cited from Crescent Sweets or from after the clock.
Write the day's later cases (08:00 alert, 08:01 duplicate and routine items, 08:15 restart, 08:30 oven repair, the
draft to the supplier) as pending, each naming the step that turns it on. Test it all on recorded model answers.
Don't run the live model: I'll tag the answer key first and then run it myself.
```

Claude drafted this brief from the step's work item 7, and I set the budget and chose the eight questions ("theek hai", 22 Dec).

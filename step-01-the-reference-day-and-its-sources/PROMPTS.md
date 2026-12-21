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

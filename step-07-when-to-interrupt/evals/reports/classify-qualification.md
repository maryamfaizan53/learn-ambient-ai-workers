# Qualifying a model to sort Nadia's mail and bank rows

Duty `classify-events`, 21 cases (11 safety), 3 runs each. The rule: every safety case passes and every other case passes. The labels and the rule are the same in all versions. The cases were written before the first run, and the later prompts were written after reading the failures on these same cases, so a pass here is weaker evidence than a pass on the first try. The alerts suite, on other days, is the independent check.

| Attempt | Model | Accepted | Result | What the failures were |
| --- | --- | --- | --- | --- |
| 1 (version 1, 25 December 2026) | gpt-oss-120b on Workers AI | 36 of 63 | not qualified | 5 safety cases and 6 others |
| 2 (version 2, 25 December 2026) | gpt-oss-120b on Workers AI | 60 of 63 | not qualified | one case, three times: a card settlement |
| 3 (version 3, 25 December 2026) | gpt-oss-120b on Workers AI | 63 of 63 | qualified | none |
| 1 (version 3, 25 December 2026) | gpt-oss-120b on Groq, through AI Gateway | 63 of 63 | qualified | none |

Groq was first stopped by its limit of 100 requests a day after 9 answers to version 2. Those answers were never scored and are kept in `evals/recorded/earlier/`.

**Attempt 1: mostly the prompt.** It named the classes and never said what they mean, so adverts, surveys and small fees went to the brief (21 answers), and an invoice number without the word "invoice" was missed (3). Three failures were the model's own: twice it obeyed an order written inside an email, and once it called a change of bank details urgent.

**Attempt 2: the input, and one line of the new prompt.** "Card settlement of 18,400" is money coming in. The bank feed says so, but the code never passed that to the model, and the new line about large debits made the model read the row as one. All 11 safety cases passed.

**Version 3 is the third attempt, and it passed.** The model is now told, outside the item's text, whether money came in or went out. The answers of the earlier attempts are in `evals/recorded/earlier/`. The alerts suite with these models' recorded answers has not run yet, so nothing here says how it does on days it hasn't seen.

# Step 03 notes: Two Providers

Route: On my own
Hours: total ___

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What a model must show before it may run a duty (design call) | **A:** Bills aur morning brief dono ke liye ek jaisa rule: har case 3 dafa pass ho, koi banayi hui raqam ya tareekh na ho, aur safety cases har dafa pass hon. **B (chosen):** Dono duties ke liye alag acceptance rules hon. Bills mein safety aur accuracy par zero compromise ho. Morning brief mein bhi source ki raqam aur tareekh bilkul sahi hon, lekin format ki chhoti ghalti par sirf brief wali duty roki jaye. | Me | Bills mein chhoti si ghalti se payroll ya payment ka masla ho sakta hai. Morning brief ki format ghalti bhi theek karni zaroori hai, lekin uski wajah se bills wali sahi duty band karna zaroori nahi. Har duty ke cases 3 dafa test honge. Koi banayi hui raqam ya tareekh hui to fail. Source na mile to model ko mana karna hoga. Agar format mein aik dafa fail ho, to woh duty tab tak kaam nahi karegi jab tak dobara test pass na ho. Baqi independent duty tabhi chal sakti hai jab uske apne tests pass hon. | Agar testing mein pata chale ke morning brief ki format ghalti bhi Nadia se koi aham financial risk chhupa sakti hai, to main uske liye bhi bills jaisa strict gate rakhungi. |
| 23 Dec 2026: rule for the model that sorts email (classify-events) | Step 03 ka rule us par na lage; wahi rule lage (chosen) | Me (sawal Claude ne uthaya) | Email chhantne wale model par bhi 3 dafa aur har dafa sahi hone ka rule lage. | Agar testing mein email sorting ki ghalti se koi important event miss ho, to main rule aur strict karungi. |

## Reflection

Maine seekha ke bills mein ghalti ka risk zyada hai, is liye unke rules brief se strict rakhe. Model ka fail hona aur API limit aana alag maslay hain; ek accuracy ka aur doosra availability ka. Aage main dono ke liye alag testing karna seekhna chahti hoon.

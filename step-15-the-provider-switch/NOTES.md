# Step 15 notes: The Provider Switch

Route: On my own
Hours: total 1
Defence video: https://youtu.be/dwvwExbVtXk

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What a checkpoint holds, and what happens if no allowed provider qualifies (design call) | **A:** Naye model ko poora task history, drafts, sources aur approvals de diye jayen taake woh wahi se kaam shuru kar sake. **B (chosen):** Sirf zaroori task status, verified source IDs aur checked information di jaye. Purane model ki ijazat ya approval naye model ko transfer na ho. | Me | Naya model purani baat ko ghalat samajh sakta hai. Is liye usay sirf zaroori aur verified information milegi. Nadia ki approval naye model ke liye automatic permission nahi hogi. Agar koi approved model available na ho to worker financial kaam rok dega aur Nadia se poochega. **Nadia ko kya nazar aaye:** model change ki notification, pending kaam, verified information aur yeh wazahat ke abhi koi action nahi liya gaya. | Agar testing se pata chale ke kuch extra context ke baghair naya model ghalti karta hai, to main sirf woh verified context add karungi, purani permissions nahi. |

## Reflection

- **Seekha:** Provider change hone par pending kaam aur verified information transfer honi chahiye, purani permissions nahi.
- **Mushkil:** Kaam ki continuity rakhna aur purani approval ko naye model se alag rakhna.
- **Aage:** Model switching aur recovery process seekhna.

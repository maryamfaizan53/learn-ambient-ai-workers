# Step 16 notes: Many Models and the League

Route: On my own
Hours: total 3

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What a challenger must show to be promoted, and when the old model is restored (design call) | **A:** Naya model tabhi select karungi jab woh sasta aur tez ho, chahe kuch cases mein accuracy kam ho. **B (chosen):** Naya model tabhi select karungi jab woh accuracy mein purane model ke barabar ya behtar ho; kharcha aur raftaar uske baad dekhoongi. **C:** Naya model tabhi select karungi jab woh accuracy, kharcha aur raftaar teeno mein behtar ho. | Me | Mere worker mein payroll aur payment jaisi sensitive duties hain. Sirf sasta ya tez hona kaafi nahi. Naye model ko har zaroori case mein purane model jitna sahi hona chahiye. **Rule:** (1) Naye aur purane model ko same test cases par 3 dafa chalaungi. (2) Har run mein bills, payroll, supplier payment aur approval ke critical cases 100% sahi hone chahiye. (3) Naya model tabhi replace karega jab critical cases mein koi ghalti na ho aur overall accuracy bhi purane model se kam na ho. (4) Agar naya model average mein sasta ho lekin payroll ke ek case mein bhi kamzor ho, to main usay select nahi karungi. (5) Agar live use mein payroll, payment ya approval ki ek bhi critical ghalti aaye, to purana approved model wapas lagaungi aur naye model ki testing rok dungi. | Agar testing mein koi critical case miss ho, to main replacement rok kar pehle uski wajah samajhungi. |

## Reflection

- **Seekha:** Model select karte waqt pehle accuracy dekhni chahiye, phir cost aur speed.
- **Mushkil:** Naye model ko same test cases par compare karna. Payroll jaisa critical test fail ho to sasta model bhi accept nahi kar sakti.
- **Aage:** Model evaluation aur rollback testing seekhna.

# Step 07 notes: When to Interrupt

Route: On my own
Hours: total 2.5

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| When the worker may interrupt Nadia, and my pass rule (design call) | **A:** Har urgent email ya unusual activity par foran alert bhejein, chahe baad mein woh important na nikle. **B (chosen):** Sirf asal business risk par foran alert bhejein. Baqi cheezein morning brief mein dikhayein. | Me | Sirf email mein "URGENT" likha hona kaafi nahi. Payment bounce hone ka risk, supplier ki delivery rukna ya books ki deadline miss hona asal urgent situations hain. **Foran alert:** payment bounce ka risk, supplier delivery rokne ki tasdeeq ya deadline ka foran khatra. **Morning brief:** routine invoices, normal reminders aur doosri non-urgent updates. **Bilkul alert nahi:** duplicate events, irrelevant emails aur aisi baatein jin ka business par koi asar nahi. **Raat 10 se subah 7 tak:** sirf aisa critical alert phone par aaye jo subah tak wait nahi kar sakta; baqi updates subah ke brief mein. **Pass ka rule:** koi critical alert miss nahi hona chahiye (recall 100%), false urgent alerts zero hon aur khamosh din par zero notifications hon. Das faltu alerts bhejne ke bajaye ek zaroori alert miss hona zyada khatarnaak hai. | Agar testing mein critical alert miss ho ya false alerts zyada aayen, to main urgency ke rules dobara set karungi. |
| 23 Dec 2026: how many times each test day runs | 1 dafa; 3 dafa (chosen) | Me (sawal Claude ne uthaya) | Har test din 3 dafa chale, taake result consistent ho. | Agar 3 runs mein bhi result consistent na aaye, to main zyada runs rakhungi. |
| 25 Dec 2026: when a bill reminder may interrupt | Har bill par alert, 2 din pehle, ya 1 hafta pehle | Me (Claude ne 2 din tajweez kiye) | 2 din theek hain kyunke Nadia ko payment ka intezam karne ke liye waqt mil jata hai. Jis bill ke paise available hain aur payment time par ho sakti hai, us par baar baar alert dene ki zaroorat nahi. | Agar 2 din mein payment arrange karna mushkil ho ya reminders ki wajah se zaroori bills miss hon, to main yeh rule badal dungi. |

## AI ki madad

Email ke 21 labels Claude ne draft kiye. Unhein check karte waqt maine ek AI assistant se bhi suggestion li, phir khud dekh kar final kiya.

## Reflection

Maine zaroori alert miss hone se bachne ko zyada ahmiyat di, lekin faltu urgent alerts bhi nahi chahti. Is liye critical alerts alag rakhe aur routine cheezein brief mein rakhin. Aage alert accuracy aur false alerts ko measure karna chahti hoon.

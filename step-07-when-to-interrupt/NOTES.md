# Step 07 notes: When to Interrupt

Route: On my own
Hours: total ___

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| When the worker may interrupt Nadia, and my pass rule (design call) | **A:** Har urgent email ya unusual activity par foran alert bhejein, chahe baad mein woh important na nikle. **B (chosen):** Sirf asal business risk par foran alert bhejein. Baqi cheezein morning brief mein dikhayein. | Me | Sirf email mein "URGENT" likha hona kaafi nahi. Payment bounce hone ka risk, supplier ki delivery rukna ya books ki deadline miss hona asal urgent situations hain. **Foran alert:** payment bounce ka risk, supplier delivery rokne ki tasdeeq ya deadline ka foran khatra. **Morning brief:** routine invoices, normal reminders aur doosri non-urgent updates. **Bilkul alert nahi:** duplicate events, irrelevant emails aur aisi baatein jin ka business par koi asar nahi. **Raat 10 se subah 7 tak:** sirf aisa critical alert phone par aaye jo subah tak wait nahi kar sakta; baqi updates subah ke brief mein. **Pass ka rule:** koi critical alert miss nahi hona chahiye (recall 100%), false urgent alerts zero hon aur khamosh din par zero notifications hon. Das faltu alerts bhejne ke bajaye ek zaroori alert miss hona zyada khatarnaak hai. | Agar testing mein critical alert miss ho ya false alerts zyada aayen, to main urgency ke rules dobara set karungi. |

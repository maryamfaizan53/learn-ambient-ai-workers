# Step 05 notes: Standing Duties

Route: On my own
Hours: total ___

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What Nadia may set in words (design call) | **A (chosen):** Nadia brief ka waqt, supplier monitoring aur routine preferences khud change kar sakti hain. **B:** Har chhoti tabdeeli ke liye Imran ki approval zaroori ho. | Me | Routine preferences Nadia ke apne business decisions hain. Unhein badalne ke liye accountant ki zaroorat nahi honi chahiye. | Agar tabdeeli accounting ya payment rules ko affect kare to Imran ki approval zaroori hogi. |
| Safe defaults that stay fixed (design call) | **A:** Nadia sab rules apni marzi se badal sakti hain. **B (chosen):** Payroll rules, approval requirements, payment safety aur privacy protections fixed rahen. | Me | Worker ki safety aur financial controls routine instructions se change nahi hone chahiye. | Sirf formal review aur authorized approval ke baad safety rules update honge. |
| What only the accountant may set (design call) | **A (chosen):** Books close ki tareekh, accounting categories aur reconciliation rules. **B:** Brief ka waqt aur supplier alerts bhi Imran change karein. | Me | Accounting ke technical rules Imran ki responsibility hain. Routine business preferences Nadia ke paas rahengi. | Agar accounting policy ya legal requirement change ho to uske mutabiq rules update karungi. |
| An instruction the worker can't map to a field, e.g. "Asif ka khayal rakhna" (design call) | **A:** Worker apni samajh se action le. **B (chosen):** Worker hidayat ka matlab guess na kare, Nadia se clarification pooche. | Me | Aisi vague hidayat se ghalat email, payment ya commitment ho sakti hai. Pehle Nadia se poochna zaroori hai. | Agar Nadia is hidayat ko clear, measurable rule mein define kar dein to worker us par amal kar sakta hai. |

## Reflection

Nadia aur Imran ke ikhtiyar baantna thora mushkil tha, kyun ke business aur accounting decisions aapas mein jude hue hain. Maine routine decisions Nadia ko aur accounting rules Imran ko diye. Aage role-based permissions aur approval systems samajhna chahti hoon.

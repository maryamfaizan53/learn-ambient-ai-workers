# Step 06 notes: Triggers, Once per Event

Route: On my own
Hours: total ___

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Schedule or event for each duty, and what counts as the same event (design call) | **A:** Har duty sirf fixed time par chale. Email aur bank updates agle morning brief mein check hon. **B (chosen):** Morning brief fixed time par chale aur important events aate hi worker unhein check kare. Duplicate pehchanne ke liye har source ki apni ID use ho. | Me | Morning brief 07:30 par milna chahiye, lekin supplier delivery rokne ki dhamki de to usay agle din tak nahi rok sakte. **Email:** wahi Message-ID ho to wahi email hai; sirf matlab milta ho to duplicate nahi maanungi. **Invoice:** supplier ka naam aur invoice number dono same hon to duplicate samjhenge. **Bank:** wahi bank row ID ho to wahi transaction hai; sirf raqam aur tareekh same hone se duplicate nahi kahenge, kyun ke ek din mein do asli transactions bhi ho sakti hain. | Agar kisi source ki unique ID available na ho, to worker khud duplicate decide karne ke bajaye Nadia se confirmation lega. |
| 23 Dec 2026: new email that threatens delivery on a known invoice | Email chhor dein; sirf options badlen to batayein; Nadia ko foran batayein (chosen) | Me (sawal Claude ne uthaya) | Delivery rukne ki dhamki urgent hai, chahe invoice pehle se maujood ho. | Agar dhamki sirf purani ya ghalat information par based ho, to main pehle uski tasdeeq karwaungi. |

## Reflection

Maine seekha ke do cheezein sirf milti-julti hone se ek nahi ho jatein. Emails, invoices aur bank entries ko match karne ke liye alag pehchan zaroori hai. Aage duplicate detection ke rules aur behtar banana seekhna chahti hoon.

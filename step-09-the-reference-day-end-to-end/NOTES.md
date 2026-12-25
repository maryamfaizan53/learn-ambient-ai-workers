# Step 09 notes: The Reference Day End to End

Route: On my own
Hours: total 4
Defence video: https://youtu.be/u5vXp_O-GK0

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What the worker may remember, and for how long (design call) | **A:** Supplier ki payment terms, alert ka waqt aur naam likhne ka tareeqa sab hamesha yaad rakhe. **B (chosen):** Har baat ki alag expiry ho. Supplier ki payment preference 30 din, alert ka waqt 90 din aur naam likhne ka tareeqa 90 din yaad rakhe. Expiry ke baad Nadia se dobara confirmation le. | Me | Main nahi chahti ke worker purani information par bharosa karke ghalat payment ya alert kare. Supplier ki terms badal sakti hain, is liye unhein jaldi confirm karna zaroori hai. Alert ka waqt aur naam likhne ka tareeqa bhi Nadia ki confirmation ke baad hi save hon. Email se koi baat yaad nahi rakhi jayegi. Save karne se pehle worker poochega ke yeh sirf is dafa ke liye hai ya hamesha, kis supplier ke liye hai aur kab tak yaad rakhni hai. Sab se zyada nuqsan purani supplier payment preference ko hamesha yaad rakhne se ho sakta hai. | Agar supplier ki terms baar baar badalti hon ya Nadia ko har dafa dobara batana mushkil ho, to main expiry ka waqt badal sakti hoon. Lekin payroll rule kabhi memory se change nahi hoga. |
| 23 Dec 2026: expiry of alert-time preferences | Duty ki setting mein bina expiry ke rehne dein; 90 din baad dobara poochein (chosen) | Me (sawal Claude ne uthaya) | 90 din baad Nadia se dobara confirmation lein. | Agar Nadia ko baar baar setting confirm karna mushkil lage, to main expiry ka waqt badalne par sochungi. |

## Reflection

Maine seekha ke har baat hamesha yaad rakhna khatarnaak ho sakta hai, kyun ke purani preference ya information baad mein ghalat faisla karwa sakti hai. Is liye memory ki expiry aur confirmation zaroori rakhi. Aage memory controls aur expiry policies ko behtar samajhna chahti hoon.

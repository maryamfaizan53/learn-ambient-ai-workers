# Step 17 notes: The Matched Reference Benchmark

Route: On my own
Hours: total 2.5

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What counts as the same work (design call) | **A (chosen):** Duet bank CSV na parh sake to usay supported format mein convert karungi. **B:** Dono ko sirf wohi files dungi jo woh khud support karte hain. | Me | Dono ko same data milna chahiye. Sirf format ki wajah se Duet ko disadvantage nahi dena chahti. Conversion dono ke liye same hogi. **Ijazatein:** dono ko same files, same read-only access aur same test cases milenge. Kisi ko payment, email send ya financial changes ki permission nahi milegi. **Fairness ka risk:** agar main apne worker ke liye special format, extra instructions ya zyada context doon aur Duet ko na doon, to comparison mere worker ke haq mein ho jayega. | Agar Duet ko supported format dene ke baad bhi worker ko unfair advantage mil raha ho, to main test ka tareeqa dobara check karungi. |
| 23 Dec 2026: what I record as a coverage gap | Failure likhna; unsupported capability likhna (chosen) | Me (sawal Claude ne uthaya) | Format convert karne ke baad bhi Duet kaam na kar sake to record mein likhungi: "Duet unable to complete this task, even after supported format conversion." Us case ko failure nahi, unsupported capability mark karungi. Dono ke results alag record honge, taake comparison fair rahe. | Wahi jo upar wali row mein hai. |

## Reflection

- **Seekha:** Fair comparison ke liye dono providers ko same data, instructions aur permissions deni chahiye.
- **Mushkil:** Duet ka clean test nahi ho saka kyunke woh meri existing account memory use kar raha tha, jahan yeh project pehle se maujood tha. Saaf test account par Pro plan available nahi tha, is liye fair comparison nahi ho saka aur maine unavailable record kiya.
- **Aage:** Different providers ki capabilities ko fairly test karna seekhna.

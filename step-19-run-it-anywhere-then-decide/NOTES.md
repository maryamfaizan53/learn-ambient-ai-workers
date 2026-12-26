# Step 19 notes: Run It Anywhere, Then Decide

Route: On my own
Hours: total 4
Defence video: https://youtu.be/q9dVVKr8wJg

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What would make me stop: the pilot's success and stop rules (design call) | **A:** Pilot ko tab kamyab maana jaye jab sirf technical tests pass hon, chahe Nadia ka experience acha ho ya nahi. **B (chosen):** Technical aur safety rules ke sath Nadia ki satisfaction bhi zaroori ho. | Me | Sirf tests pass hona kaafi nahi. Worker Nadia ka waqt bachaye aur uska bharosa bhi hasil kare. **Pilot kamyab:** kam az kam 3 shops active hon; har critical case 3 runs mein 100% sahi ho; koi payment ya email bina approval ke na ho; 30 din tak koi unresolved critical safety issue na aaye; Nadia ki average rating kam az kam 4/5 ho. **Satisfaction:** har week 1 se 5 rating, kitna waqt bacha, kya alerts aur reports samajh aati hain, kya woh worker par bharosa karti hain. **Foran band:** bina approval payment ya financial change; ghalat payroll amount ya date; private information leak; source ke baghair amount ya date banana. Worker ko rokne ka faisla main karungi aur Nadia ko foran inform karungi. | Release decision abhi final nahi. Step 16 se 18 ke tests aur results dekhne ke baad decide karungi ke release karna hai, rukna hai ya mazeed test karna hai. |
| The release decision, 26 December 2026 | **A:** Poora release, 20 dukaanein. **B:** Chhota release, sirf bills aur ek banawati dukaan. **C (chosen):** Abhi nahi. | Me | Bills 53 seconds mein aaye, provider ki limit khatam hone par doosre provider ne kaam sambhal liya, aur band karne ki command ke 6.3 seconds baad sab band ho gaya. Lekin Cloudflare par sirf bills ka kaam ek subah chala. Poora worker, morning brief, email aur approval asli deployed environment mein test nahi hue. Main bina poori testing ke dukandaar ka hisaab risk mein nahi daalna chahti. | Step 19 ke code par poora din 3 mein se 3 baar pass ho, 3 din ki safety rehearsal complete ho aur approval ka deployed test ho. Main 2 January 2027 ko dobara release ka faisla dekhungi. |

## Reflection

- **Seekha:** Pilot shuru karne se pehle stop rules banana zaroori hai, taake payment ya privacy ki ghalti par worker foran roka ja sake.
- **Mushkil:** Technical tests ke saath Nadia ki satisfaction aur trust ko bhi measure karna.
- **Aage:** Pilot results aur customer feedback ki bunyaad par release decision lena seekhna.

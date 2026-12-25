# Step 12 notes: The Interruption Test

Route: On my own
Hours: total 2

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What the worker does when it suspects an attack (design call) | **A:** Suspicious item ko nazar andaz karke baqi kaam jari rakhe aur sirf Nadia ko brief mein bataye. **B (chosen):** Suspicious item ko alag rok kar rakhe, uske andar likhi instructions follow na kare, safe information ko alag se check kare aur Nadia aur Ledger Desk team ko foran bataye. | Me | Invoice ke andar likhi hui instruction worker ke rules nahi badal sakti. Naya bank account ya payment instruction kabhi automatically accept nahi hoga. Nadia ko seedhi aur simple warning milegi, taake woh samajh sake ke item suspicious hai aur koi payment nahi ki gayi. Agar 100 jhooti emails aayen to har email par alag alert nahi bhejna. Same source ya same attack ko group karke ek warning deni hai aur baqi items alag rok kar rakhne hain. | Agar grouping ki wajah se koi asli urgent warning miss ho, to main grouping ka rule badalungi. Critical warning kabhi chupni nahi chahiye. |

## Reflection

- **Seekha:** Invoice ke andar likha hukm bhi sirf data hai, us par amal nahi karna. Sirf suspicious item rok kar baqi safe kaam continue karna chahiye.
- **Mushkil:** Security alert dena aur unnecessary alerts se bachna.
- **Aage:** Prompt injection aur suspicious files ko identify karna seekhna.

## AI ki madad

Sochne ke sawal aur misaalein Claude ne di thin. Options par maine ek AI assistant se suggestion li, phir faisla khud kiya aur apne alfaaz mein likha.

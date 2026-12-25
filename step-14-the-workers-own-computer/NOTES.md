# Step 14 notes: The Worker's Own Computer

Route: On my own
Hours: total 2

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| What the model may write and run (design call) | **A:** Model apna code likhe aur computer par zaroorat ke mutabiq files save kare. **B (chosen):** Model sirf approved scripts chala sake. Read-only kaam ke liye azadi ho, lekin raqam aur financial calculations fixed scripts se hon. Files limited folder mein rakhi jayen. | Me | Model ke likhe hue code se financial calculation mein ghalti aa sakti hai. Is liye raqam aur balance ke liye tested scripts use hon. Files sirf zaroorat ke mutabiq save hon, poore computer ka snapshot na banaya jaye. Files 30 din tak limited folder mein rakhi jayen. Computer 15 minute idle rahe to band ho jaye. Books close ke din computer na chale to worker khud se koi financial action na kare; Nadia ko foran bataye aur kaam pending rakhe. | Agar 30 din ka record audit ke liye kaafi na ho, to main retention period barha sakti hoon, lekin sirf approved files ke liye. |

## Reflection

- **Seekha:** Financial calculations tested scripts se karwani chahiye taake model apni taraf se amount change na kare.
- **Mushkil:** Files ki access aur computer ke resources ko limited rakhna.
- **Aage:** Scripts aur background jobs ki security aur reliability seekhna.

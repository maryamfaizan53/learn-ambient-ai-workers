# Screens (step 22)

> **Status: the co-founder's draft, written from the screen as built on 13 Dec 2026.** The step asks the founder to sketch the screen herself: what the person sees, what they can do, and the one decision it helps them make. Change anything here, and the code follows.

## Udhaar review (`ui://ledger-desk/udhaar-review.html`, tool `udhaar_review`)

- **The one decision:** "Are these waiting entries right?", one by one.
- **What the owner sees:**
  - the waiting entries, oldest first, each as its "sahi hai?" question;
  - who owes what, with the as-of time.
- **What the owner can do:**
  - press **Haan, sahi hai** or **Nahi** on each entry;
  - each press calls `answer_udhaar_from_screen`, a tool only the screen can see, which the server checks as the signed-in person (owner only).
- **Role needed:** owner (contract "a").
- **Without a screen:** the same tool's text answer lists everything, with each entry's id, and says to use `confirm_udhaar` (which asks the owner in the app's own form).
- **Payload budget (co-founder's default, the founder decides):**
  - at most 50 rows per list;
  - the result under 32 KB;
  - the screen file under 512 KB (it is 421 KB, mostly the official MCP Apps library).
- **Safety:** customer names are shown as text only; nothing is loaded from the internet; it follows the host's light or dark theme.

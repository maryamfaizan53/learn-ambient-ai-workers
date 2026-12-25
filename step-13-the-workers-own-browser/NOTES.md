# Step 13 notes: The Worker's Own Browser

Route: On my own
Hours: total 3

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Who drives the browser (design call) | **A:** Model khud browser chalaye, lekin sirf approved websites par. **B:** Har browser step fixed code se chale; model sirf page se nikla hua text parhe. **C (chosen):** Sign in aur submit fixed code se hon, model ko sirf parhne ki azadi ho. | Me | Portal ka design badal sakta hai, is liye fixed code fail ho sakta hai. Lekin model ko login ya submit karne ki azadi dena bhi risky hai. Model sirf statement parhega, koi payment ya submission nahi karega. OTP ya CAPTCHA aaye to 5 minute insaan ka intezar karega. Jawab na mile to ruk jayega aur Nadia ko batayega. | Agar portal ke changes se fixed login code baar baar fail ho, to main usay update karungi, lekin login aur submit model ke hawale nahi karungi. |

## Reflection

- **Seekha:** Login aur submit code ke control mein hon to model khud se sensitive action nahi kar sakta.
- **Mushkil:** OTP aur CAPTCHA aane par worker ko safely rokna aur human ka wait karwana.
- **Aage:** Browser automation aur secure login ke bare mein seekhna.

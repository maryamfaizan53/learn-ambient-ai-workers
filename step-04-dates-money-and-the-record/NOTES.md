# Step 04 notes: Dates, Money and the Record

Route: On my own
Hours: total 2
Defence video: https://youtu.be/u5nGRj6mmOw

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| When the sources don't agree: bank feed late (design call) | **A:** Purane balance par options de de. **B:** Options de, lekin clearly "check nahi hua" likhe. **C (chosen):** Nadia se pooche. | Me | Bank ka latest balance confirm na ho to payment ka faisla nahi karna chahiye. Nadia se updated statement ya balance confirm karwaungi. | Agar bank feed dobara reliable ho jaye to worker verified balance use kar sakta hai. |
| Cash forecast missing (design call) | **A:** Purane forecast se Monday ki expected amount bata de. **B (chosen):** Options de, lekin "check nahi hua" likhe. **C:** Nadia se updated forecast pooche. | Me | Forecast ke baghair bhi worker confirmed bank balance aur baqi maloomat ki bunyaad par options dikha sakta hai, lekin Monday ki expected income ko confirmed nahi bata sakta. | Agar Monday ki expected income payment decision ko materially affect karti ho, to Nadia se forecast confirm karwaungi. |
| Invoice amount differs from the payment run, e.g. 84,000 and 48,000 (design call) | **A:** Chhoti raqam pay karne ka option de. **B:** Dono raqmein dikha kar "check nahi hua" likhe. **C (chosen):** Nadia se pooche aur payment ka option rok de. | Me | Dono raqmon mein farq hai. Worker khud decide nahi kar sakta ke kaunsi sahi hai. Nadia aur zaroorat par Imran se tasdeeq karwaungi. | Agar Imran verified correction de aur invoice se match ho jaye to payment option dobara ban sakta hai. |
| No confident wrong option (design call) | Purana balance, andazay ka forecast ya ghalat raqam ko confirmed samajh lena; har option ke saath source aur verification status dikhana (chosen) | Me | Har option ke saath source aur verification status dikhana zaroori hai. Missing ya conflicting data ko kabhi confirmed nahi kehna. | - |

## Reflection

Raqam ka farq sab se mushkil laga, kyun ke invoice aur payment run mein Rs 84,000 aur Rs 48,000 ka difference tha. Maine faisla kiya ke worker khud amount select nahi karega, Nadia se confirmation lega. Aage conflicting data ko safely handle karna seekhna chahti hoon.

- Seekha: Payment ki tareekh code se check honi chahiye, model par nahi chhorni chahiye.
- Mushkil: Model ne supplier ki Thursday deadline ke bajaye Wednesday choose kar li. Code mein rule lagaya to dobara rehearsal 3/3 pass hui.
- Aage: Main samajhna chahti hoon ke financial kaam mein fixed rules model ki ghaltiyon se kaise bachate hain.

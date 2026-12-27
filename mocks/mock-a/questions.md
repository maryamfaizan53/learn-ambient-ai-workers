# PCSF-F Domain 9 Mock A, Version 2: Questions

> ⏱️ **Sit it like the real exam.** 20 questions, 35 minutes, closed book: no notes, no AI help, no other tabs. That is the real exam's pace of about 1 minute 40 seconds a question. Write your answers on paper or in your `NOTES.md` as you go (for example `1. B`, `2. A, C`), and don't open [answers.md](answers.md) until the 35 minutes are up. Each question says how many answers to choose; a choose-two question scores only if both choices are right. Or sit it in the bootcamp's [practice-questions skill](../../docs/practice-questions.md)'s timed mode: in a new session, say `Mock A`; it keeps the 35 minutes, shows one question at a time, records your answers in `step-19-run-it-anywhere-then-decide/work/mock-a/my-answers.md` and gives no verdict and no help until you finish. You can also sit it on [its own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/mock-a.html), which keeps the time and shows no answer before the end. Never paste a question into a chat yourself.

> 📝 **About this mock.** It covers Domain 9 of the [PCSF-F exam](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md), *Ambient Workers and Model Independence*: 20 questions, the same number the exam gives the domain, across all ten objectives. 10 of the questions are on three shared cases, three or four on each, and the others stand alone. A case holds for the questions under it, down to the next heading: look in it for the fact or the constraint that decides each question. It shares no question with Mock B, with any step's practice questions or with the Domain 9 questions in the full mocks, so your scores can be compared. Claude wrote the questions for this bootcamp; they are not taken from the exam, and no human expert has checked the answer key yet.

> **Version 2, 27 December 2026.** All of the questions are new. If you sat the first version, don't compare the two scores.

#### Case 1: Before the boats land

> Tidemark Works, a startup in Tromso, sells a worker to small fish plants in northern Norway. At one plant, Solveig is the manager. The worker reads the boats' messages, keeps one task for each trip, and orders the ice.
>
> On the way home, a boat reports its catch and its landing time. It reports again whenever something changes, and every message has a new ID. Boats from different ports often have the same name, so the harbour office gives each trip a number. The ice must be on the quay when the boat lands. The ice factory delivers within an hour, day and night.
>
> **Constraints**
>
> 1. A trip is unloaded once, and it gets one ice order. That order can be changed until the boat lands. The boat's newest message counts for it.
> 2. Solveig sleeps from 22:00 to 05:30, when she reads the brief. The worker may wake her only for a decision that can't wait until then.
> 3. The worker may order ice by itself up to 4,000 kroner for a trip. Above that, Solveig approves the exact order.
> 4. The plant pays the harbour a fee for each landing, by the weight on the plant's own scale.

**1.** Each ice order needs a key, so that the same ice is never ordered twice. What should the key be made of? *Choose one.*

- **A.** The message's ID and the word "ice"
- **B.** The boat's name and the landing day
- **C.** The trip's number and the catch in tonnes
- **D.** The trip's number and the word "ice"

**2.** At 23:40 a boat reports a much bigger catch. It lands at 08:00, and its ice now costs 6,500 kroner. What should the worker do? *Choose one.*

- **A.** Order ice for 4,000 kroner now, and the rest after 05:30
- **B.** Prepare the order, and put it first in the brief at 05:30
- **C.** Order the ice now, and explain it in the brief at 05:30
- **D.** Wake Solveig now, with the order ready for her approval

**3.** One afternoon, Solveig approves an ice order of 5,200 kroner. Before it is sent, the boat reports a smaller catch, and the ice now costs 3,600 kroner. What should the worker do? *Choose one.*

- **A.** Send no order until the boat has landed and is weighed
- **B.** Show Solveig the new order, and wait for her approval
- **C.** Order the ice for 3,600 kroner without a new question
- **D.** Send the order for 5,200 kroner, as she approved it

**4.** The worker prepares the form for the harbour fee. The boat's last message says 5.2 tonnes, and the plant weighed 4.9 tonnes. What should the form say? *Choose one.*

- **A.** 4.9 tonnes, once the boat has confirmed it
- **B.** No weight yet, and a question to Solveig
- **C.** 4.9 tonnes, with no question to anyone
- **D.** 5.2 tonnes, with no question to anyone

#### Single questions

**5.** Varmekloss in Trondheim runs a worker that orders parts for people who repair heaters. It sends an order to a dealer and gets no answer. The dealer saves the key of every order. If a key comes again, the dealer only repeats its first answer. Its list of orders is updated once a day, in the night. The last parcel today leaves in 20 minutes. What should the worker do? *Choose one.*

- **A.** Send the same order again, with the same key
- **B.** Wait for the night, and then decide what to do
- **C.** Look for the order in the dealer's list first
- **D.** Send the same order again, with a new key

**6.** Tanti Watch in Rajshahi warns weaving mills when yarn will come late. A mill that isn't warned stands still for a day. The owner reads every warning, and switches the worker off if there are more than 30 in a month. Four sets of rules ran on the same month, in which yarn was late 12 times:

```text
Rules    Warnings sent   Of these, yarn really late
Set 1    9               9
Set 2    20              12
Set 3    46              12
Set 4    14              11
```

Which set should Tanti Watch use? *Choose one.*

- **A.** Set 3
- **B.** Set 4
- **C.** Set 2
- **D.** Set 1

**7.** Kertvonal in Szeged compares its worker for garden centres with a general assistant. Both do ten tasks, three times each. Four tasks need the stock list. The worker gets it as a table. The assistant gets a photo, although it can read tables too. A garden expert scores the answers without the names. In a run of another task, the assistant starts well, then stops with an error. Which two changes does the comparison need? *Choose two.*

- **A.** Count the run that stopped as a failed run
- **B.** Give both systems the table, and run those four tasks again
- **C.** Repeat the run that stopped until it ends normally
- **D.** Tell the expert which system wrote each answer

**8.** Nokshi Loop in Dhaka sells a worker to tailors. A buyer wants a table that compares it with a well-known assistant. One row is called "Offers a morning brief". The assistant isn't sold in Bangladesh, so Nokshi Loop can't try it. Its maker's website, read today, describes the brief. What belongs in the assistant's cell? *Choose one.*

- **A.** Unavailable, because Nokshi Loop couldn't run the product itself
- **B.** Yes, measured, with the screenshots of a tailor who uses it abroad
- **C.** Yes, documented by the maker, with the link and today's date
- **D.** Not enough evidence, until both products have run on the same day

#### Case 2: Papers for the morning truck

> Borvonal, a startup in Eger, sells a worker to small Hungarian wine makers. When an export order arrives by mail, the worker prepares the customs papers. If a detail is missing, it asks the wine maker. The answers and each version of the papers are saved in the record.
>
> A wine maker pays 60 dollars a month. A normal month has 40 orders, and the month after the harvest has 120. The present model costs 0.40 dollars for each order. A clerk at Borvonal also checks every order, which costs 1 dollar.
>
> **Constraints**
>
> 1. The papers must be ready 10 minutes after the order's last detail has arrived.
> 2. A model that copies even one amount or date wrongly in a test may not do this work.
> 3. The contract with Torony Cellar forbids the provider Norda. The other customers allow every provider.
> 4. The rule for a new model was written in May. It must get as many hidden cases right in all three runs as the present model, or more. The model itself, without the clerk, must also cost at least 10 percent less.

**9.** In June, Borvonal tests three new models on the 60 hidden cases:

```text
Model            Slowest order  Wrong copies  Right in all 3 runs  Model cost an order
Alma (present)   4 minutes      0             55 of 60             $0.40
Korte            3 minutes      0             55 of 60             $0.32
Szilva           2 minutes      1             58 of 60             $0.19
Meggy            14 minutes     0             59 of 60             $0.22
```

Leave Torony Cellar aside. Which model should prepare the papers of all the other customers from July? *Choose one.*

- **A.** Alma
- **B.** Szilva
- **C.** Meggy
- **D.** Korte

**10.** The last detail for Torony Cellar's papers arrived at 09:58. At 10:02 the papers are half done, and the present provider stops working. It says that it will be back at 10:07. Two other models have passed every test, one from Norda and one from Veld. Each needs up to four minutes for a whole order, and Norda's is cheaper. What should the worker do? *Choose one.*

- **A.** Load the saved version, and finish on the Norda model
- **B.** Start again from the order's mail, on the Veld model
- **C.** Load the saved version, and finish on the Veld model
- **D.** Keep the saved version until the provider works again

**11.** Borvonal loses money in the month after the harvest. It can make one change. Which one leaves the most money from each customer in that month? *Choose one.*

- **A.** Raise the monthly price from 60 dollars to 100 dollars
- **B.** Let the clerk check only every second order from now on
- **C.** Use a model that costs half as much for each order
- **D.** Charge 1.50 dollars for each order, and no monthly price

#### Single questions

**12.** Khady manages four restaurant kitchens in Dakar, two of them for her brother. She tells her worker: "Warn me before my kitchens run out of gas. Never on Sundays." The worker sees the gas level in all four. The gas seller drives to her part of the town on certain days only. Khady places every order herself. Which two questions should the worker ask before it writes the duty? *Choose two.*

- **A.** Up to what price may I order gas without you?
- **B.** Do you also mean your brother's two kitchens?
- **C.** How many days before the end do you need to know?
- **D.** May I still warn you on a Sunday if a kitchen is almost empty?

**13.** Buzon Claro in Merida answers mail for museums. Its rule from March says: after a week beside the old model, a new one must do as well on 50 hidden cases, invent nothing and cost 15 percent less. The week is over. Both get 46 right. The new one invented nothing and costs 18 percent less. On the cases used to tune the prompts, it does worse: 38 against 40. What should Buzon Claro do? *Choose one.*

- **A.** Let the new model run beside the old one for one more week
- **B.** Keep the old model until the new one also wins on the tuning cases
- **C.** Switch to the new model for half of the museums, and compare again
- **D.** Switch to the new model, and save the results with the decision

**14.** Pado Parts in Seoul imports boat engines. Its worker plans the trucks. A truck needs the ship to be in two hours earlier. The worker finds:

```text
Shipping line's mail    ship arrives 4 May, 23:30 UTC
Harbour's notice        ship arrives 5 May, 08:30 Korean time (UTC+9)
Truck                   booked for 5 May, 11:00 Korean time
```

What should the worker do? *Choose one.*

- **A.** Ask the shipping line which time is right
- **B.** Keep the truck, and send no message
- **C.** Show the two times to a person, and wait
- **D.** Move the truck to the early morning of 5 May

#### Case 3: Night work on city streets

> Cruce Listo, a startup in Monterrey, sells a worker to companies that repair streets at night. For each job, the worker asks the city for a permit. The city has only a website, so the worker uses its own browser there. The upload of a plan takes about 45 minutes.
>
> At one customer, Arturo is the director and Lidia runs the office. After the upload, the website sometimes asks for a code that comes to Lidia's phone. It waits an hour for the code. Then it closes the session, and the plan is lost. It shows every request that it has received, with the exact time, and the list is always up to date.
>
> **Constraints**
>
> 1. Arturo approves each request before it is sent: the street, the dates and the plan.
> 2. The city takes 900 pesos for every request that it receives, even if the same street is already on its list.
> 3. A request must be in by 17:00, or the crew can't work the next night.
> 4. Engineers from outside draw the plans. New dates always need a new plan, and mistakes in it are common. Lidia used to draw such plans, and finds the mistakes.

**15.** At 15:40 the website asks for the code. Lidia is in a meeting until 16:20. What should the worker do? *Choose one.*

- **A.** Tell Lidia now, and ask for the code by message
- **B.** Tell Lidia now, and open a new session at 16:20
- **C.** Tell Lidia now, and leave the request to a person
- **D.** Tell Lidia now, and hold this session till then

**16.** In the morning, Lidia sent a request for Olmo Street with the wrong plan. Arturo then approved a new request with plan 4. The worker sends it at 15:31, and the connection breaks. At 15:35 the city's list shows:

```text
Street   Dates       Plan     Received
Olmo     12-16 May   plan 3   09:12
Roble    14-15 May   plan 1   11:40
```

What should the worker do now? *Choose one.*

- **A.** Record the result as unknown until the morning
- **B.** Send the approved request with plan 4 once more
- **C.** Ask Arturo to approve the request once again
- **D.** Record the request for Olmo Street as received

**17.** Rain often stops a crew for some days, and the job then needs a new request. Arturo says that he has to approve far too much. Which permission should the worker offer him, to last until the end of June? *Choose one.*

- **A.** To send any request that costs up to 900 pesos
- **B.** To send a request for a street approved before
- **C.** To send a request again if only its dates are new
- **D.** To send a request again after Lidia has checked it

#### Single questions

**18.** Baobab Route in Thies runs a worker for bus companies. Before every model call, code checks three limits for the company. The next call costs 0.25 dollars at most. The meter shows:

```text
                        Limit      Spent so far
This task               $2.00      $1.70
This duty, today        $10.00     $9.60
This company, May       $150.00    $149.70
```

What should the code do? *Choose one.*

- **A.** Make the call, and check again before the next one
- **B.** Stop, because the company would pass its limit
- **C.** Stop, because the task would pass its limit
- **D.** Make the call with a cheaper model than planned

**19.** Teranga Care in Saint-Louis runs a worker for private clinics. One clinic forbids the provider Orva. Teranga's own log for one night shows these lines for the clinic, and the gateway's log agrees:

```text
01:10  Telvi  sent, answer received
01:14  Orva   refused by policy, 0 bytes sent
01:15  Telvi  sent, answer received
02:40  Orva   sent, no answer after 30 seconds
```

What should Teranga Care tell the clinic about that night? *Choose one.*

- **A.** No request went out to Orva
- **B.** One request went out to Orva
- **C.** It isn't known if any went out
- **D.** Two requests went out to Orva

**20.** Sori Desk in Busan sells a worker to piano repair shops. A shop owner compares it with a general assistant, which can work on the owner's own laptop. Sori Desk's worker can't. The shop needs one thing from the laptop, the price list. Its program can mail the whole list to any address every night. What should the comparison say about work on the laptop? *Choose one.*

- **A.** A gap, which Sori Desk will close with its next version
- **B.** A gap, so the worker can't use the shop's price list yet
- **C.** No difference, because this shop gets the price list either way
- **D.** A gap, though the worker can get the price list another way

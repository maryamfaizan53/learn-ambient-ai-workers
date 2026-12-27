# PCSF-F Full Mock B, Version 2: Questions

> ⏱️ **Sit it like the real exam.** 125 questions, 210 minutes, closed book: no notes, no AI help, no other tabs, a basic calculator only. Write your answers on paper or in your `NOTES.md` as you go (for example `1. B`, `2. A, C`), and don't open [answers.md](answers.md) until the 210 minutes are up. Each question says how many answers to choose; a choose-two question scores only if both choices are right. Or sit it in the bootcamp's [practice-questions skill](../../docs/practice-questions.md)'s timed mode: in a new session, say `Full Mock B`; it keeps the 210 minutes, shows one question at a time, records your answers in `step-19-run-it-anywhere-then-decide/work/full-b/my-answers.md` and gives no verdict and no help until you finish. You can also sit it on [its own page](https://panaversity.github.io/learn-ambient-ai-workers/practice/full-b.html), which keeps the time and shows no answer before the end. Never paste a question into a chat yourself.

> 📝 **About this mock.** It is the whole PCSF-F exam in one sitting: all nine domains in the [exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md)'s counts (52 questions on Domain 4, *Building Universal AI Applications*, and 20 on Domain 9, *Ambient Workers and Model Independence*, which this bootcamp teaches), in mixed order. 62 of the questions are on 15 shared cases, three to five on each, and the others stand alone. A case holds for the questions under it, down to the next heading: look in it for the fact or the constraint that decides each question. Its 105 questions on Domains 1 to 8 were written for this bootcamp and appear nowhere in the Academy, so they are new to you even after the Academy's own mocks. It shares no question with Full Mock A, the Domain 9 mocks or any practice question in either program, so your scores can be compared. Claude wrote the questions; they are not taken from the exam. Other AI readers answered every question without seeing the keys, and the questions they disagreed on were repaired or replaced; no human expert has checked the keys yet.

> **Version 2, 27 December 2026.** All of the questions are new. If you sat the first version, don't compare the two scores.

#### Case 1: Windows for old houses

> Ilze prepared grant papers in an architect's office in Kuldiga, Latvia, for nine years. With Edgars, who builds software, she plans an AI Worker that writes applications for owners of old wooden houses who want new windows. The software will be ready in January. Ilze can also write an application by hand, in two days.
>
> Most owners go to one of 60 architects' offices. An office asks 400 euros, and it brings a builder whom it knows, because each application needs a builder's cost plan. From August the offices are full. Last autumn, each one turned away 12 owners. Every one of these owners had asked three offices, and found no place.
>
> The state also accepts applications without an office. Last year it took several from energy advisers, who had brought builders whom they knew. In a test, the worker read 56 of 60 old building plans correctly.
>
> **Constraints**
>
> 1. The state takes applications once a year, from 1 September to 30 November.
> 2. The grant also pays back what the application cost, up to 400 euros.
> 3. A house can get the grant once, and only for work that has not begun.

**1.** For the market section, Ilze needs the number of owners who gave up last autumn. Which number can she defend? *Choose one.*

- **A.** 2,160 owners
- **B.** 240 owners
- **C.** 720 owners
- **D.** 180 owners

**2.** The founders can test one assumption this week. Which one is still open, and could end the idea? *Choose one.*

- **A.** That the state accepts papers from a firm that isn't an architect's office
- **B.** That a model can read the plans of a house this old
- **C.** That owners pay 400 euros for a finished application
- **D.** That a builder makes a cost plan for owners who come alone

**3.** Ilze tests this assumption: "An owner who finds no office loses the grant for good." Four owners who found no office told her what happened next. Whose story supports it? *Choose one.*

- **A.** One sent in papers of their own, and was refused
- **B.** One calls it the worst news of the whole year
- **C.** One had the new windows put in that same October
- **D.** One has a place on an office's list for next year

**4.** It is 1 September. The open questions are answered, and four owners have signed an order. What should the pair decide at the Idea gate? *Choose one.*

- **A.** Park the idea until the worker has read more old plans
- **B.** Start as a service, with papers that Ilze writes by hand
- **C.** Proceed, and deliver the first applications in January
- **D.** Hold the gate open until ten owners have signed an order

#### Single questions

**5.** A startup in Pilar lets farmers order seeds by phone message. A security expert has given it one day. The sign-in comes from a well-known library, and the expert checked it last month. Since then, the agent has written the code that links a phone number to a farm. A daily scan reports packages with known holes. What should the expert look at? *Choose one.*

- **A.** All the code, with about an hour for each part
- **B.** The sign-in, as every door of the product needs it
- **C.** The code that links a phone number to a farm
- **D.** The packages, and what each of them can read

**6.** A startup in Porthmadog plans the volunteers of steam railways. Wales has 11 such railways, and eight joined the pilot. The target, written before, was that six stay at the full price. Seven stayed, and they work without any help from the founders. Six customers cover all of the company's costs. What is the verdict? *Choose one.*

- **A.** Launch, as the pilot has reached what it was meant to show
- **B.** Adjust, as eight customers are too few for a verdict
- **C.** Pivot, as 11 possible buyers can't carry a company
- **D.** Launch, after a survey among 40 volunteers and drivers

**7.** A worker in Luderitz, Namibia, tells restaurants the price of oysters. On 12 May it gave a wrong price. The founder reads the trace.

```text
Call 1  model asks: get_price(size "M", day "12 May")
        tool gives: 9.50, valid 1 May to 10 May
Call 2  model answers: "On 12 May, size M costs 9.50."
```

What should the founder change first? *Choose one.*

- **A.** The tool, so that it gives a price only for a day on which it is valid
- **B.** The loop, so that code compares the answer's price with the tool's
- **C.** The worker's model, so that a stronger one reads the tool's results
- **D.** The instructions, so that the model compares the two dates each time

**8.** A founder in Swansea has built a product for the safety files of climbing walls. Sports halls and schools have such walls. The same inspector visits both with the same form, and has offered to show them the product. Each may spend 90 pounds a year without asking anyone. The founder has time for one offer. Who should the first customers be? *Choose one.*

- **A.** Both groups, through the inspector's visits
- **B.** Both groups, with a version of its own for each
- **C.** The schools, as every town has several of them
- **D.** The sports halls, as one kind of buyer is enough

#### Case 2: Hives near the fields

> Medena Karta, in Dobrich, Bulgaria, warns beekeepers before farms spray their fields. The customers are 60 farms. A farm gives notice of a field and a day, in its AI app or on the startup's site. Every beekeeper with hives within 5 km must hear of it the evening before. The answer in the AI app and the evening's texts use the same function for the distance.
>
> At 20:00 the state's hive register publishes the new places of all hives. At 20:30, Medena Karta writes one text for each beekeeper, with all the fields near their hives. It sends the texts in one file to a text service, which works until 22:00. Then it calls back with the numbers that it couldn't reach, and Stoyan, a founder, phones these people.
>
> **Constraints**
>
> 1. The text service takes one file a day from each sender, and refuses every further one.
> 2. A beekeeper gets one text an evening at most.
> 3. By law, a beekeeper's own word settles where their hives stand, also by phone. The register only publishes it.
> 4. Hives and phone numbers may be used for warnings only. A farm may learn how many beekeepers it warns, and nothing else.

**9.** What should carry out the evening's work, from the text file to Stoyan's list? *Choose one.*

- **A.** A queue with one message for each beekeeper, each one retried alone
- **B.** The Cron Trigger's own handler, which sends the file and then ends
- **C.** One Workflow for each beekeeper, which waits until the text has arrived
- **D.** One Workflow for the evening, which sends the file and waits

**10.** At 20:45, a farm gives notice that it will spray tomorrow morning. 140 beekeepers have hives near this field, and a phone call takes about two minutes. What should happen? *Choose one.*

- **A.** The notice is saved, and the texts go out at 6 tomorrow
- **B.** The day is refused, and the farm is offered the day after
- **C.** The notice is saved, and a second file goes out at 21:00
- **D.** The notice is saved, and Stoyan phones all of them tonight

**11.** Stoyan calls a beekeeper on the number from the register. They say that their hives have stood by the lake since Monday. The register shows them on a hill. How should the server mark the new place in the case file? *Choose one.*

- **A.** Reported, as from a person outside the company
- **B.** Observed, as from the official source for this fact
- **C.** Inferred, as the two sources don't say the same
- **D.** Confirmed, as from a person who has the authority

**12.** Where should Medena Karta keep the beekeepers' numbers and the places of their hives? *Choose one.*

- **A.** In the record of each notice, beside its field and its day
- **B.** In one table that only the startup's own code can read
- **C.** In rows under each farm's company ID, with row-level security
- **D.** In one table that every farm can read, but not change

**13.** At 10:00 the AI app told a farm that 212 beekeepers would be warned. In the evening 214 got a text. The farm asks which number is wrong. What should the founders change? *Choose one.*

- **A.** The code, so that both ways in use one function for the distance
- **B.** The evening's texts, which should go to the 212 people from 10:00
- **C.** The app's answer, which should name the day of its hive list
- **D.** The app's answer, which should give no number before the evening

#### Single questions

**14.** A startup in Plovdiv prepares grants for repairs to old houses. On 3 June, a case file got the record "House built in 1931, reported by the owner". The worker relied on it, and sent the application on 4 June. On 9 June, the land register shows 1951. What should happen to the case file? *Choose one.*

- **A.** It gets a new record with 1951, and the one of 3 June is deleted
- **B.** The record of 3 June stays alone, as the application was sent with it
- **C.** The record of 3 June is changed to 1951, so that only one year is left
- **D.** It gets a new record with 1951, which replaces the claim of 3 June

**15.** A startup in Tukums checks building files for $12 each. The founder has looked at last month's jobs. The share of files with more than 50 pages grows each month.

```text
Length            Jobs   Our cost   A clerk asks today
Up to 10 pages    60     $3         $13
11 to 50 pages    25     $7         $20
Over 50 pages     15     $16        $60
```

How should the price change? *Choose one.*

- **A.** Ask $30 for files over 50 pages, and keep $12 for the rest
- **B.** Keep $12 for every file, as the average job leaves money
- **C.** Take no more files over 50 pages, as each one loses money
- **D.** Ask $15 for every file, as the costs of the work have grown

**16.** A startup in Dilijan has a public chat in which visitors ask about hiking trails, without signing in. An automated attack on its test copy found four things. All of them can also happen in the live chat. Which one should the founder repair first?

```text
1  The chat showed all its instructions. They repeat
   what the public help page says.
2  The chat tried 30 times to delete a trail.
   The database refused each time.
3  One visitor got 2,000 long answers in an hour.
   Each one costs us 4 cents.
4  The chat wrote a rude poem, after 15 requests
   from the same visitor.
```

Which one is it? *Choose one.*

- **A.** The tries to delete a trail, although they failed
- **B.** The instructions, which no visitor should read
- **C.** The rude poem, with a filter for such words
- **D.** The long answers, with a limit for each visitor

**17.** A startup in Liberia, Costa Rica, has a skill for the water of hotel pools. In 60 tests it opened every time and chose the right rule every time. In five tests the amount of chlorine was wrong, because the model made a mistake in the sum. What should be added to the skill? *Choose one.*

- **A.** Five more worked examples with their sums
- **B.** A small script that works out the amount
- **C.** A line that asks the model to check its sum
- **D.** A description that also names the sums

#### Case 3: Nine plants in one valley

> Jharana Systems, a startup in Kathmandu, sells a worker to owners of small hydropower plants. Sabita owns nine plants in one valley, and all nine feed the same power line. The worker watches the meters, the bills and the bank account. When a plant stops, its meter reports why.
>
> Everything is paid from one account. The bank's figures arrive at 07:00, but some days they are hours late. Bills and notices come at least ten days before their date, and only Sabita may see them. Each plant has a caretaker, who gets its alerts. Only they can close its water gate, and after a stop it must be closed within 20 minutes. The power office pays by a report that the worker sends every morning.
>
> **Constraints**
>
> 1. A payment above 10,000 rupees may be proposed only after a check against that morning's balance. Suppliers are never asked for more time.
> 2. In October, Sabita will be in the mountains for two weeks, without a network. Many bills from that time are due on the day after the return, and the worker needs two days to collect the papers for one.
> 3. The plan allows work for $20 a month. Above that, Jharana loses money on Sabita.

**18.** At 07:40 the bank's figures are still missing. A supplier wants an answer by 09:00 on a bill that is due today. It is for 12 bags of cement at 900 rupees each, and the delivery note shows 10 bags. Which TWO proposals may the worker show Sabita now? *Choose two.*

- **A.** Pay for 12 bags today, and settle it later
- **B.** Ask the supplier for a bill with 10 bags
- **C.** Ask the supplier to wait until Friday
- **D.** Pay for 10 bags today, from the account

**19.** How should the worker's duty for bills and notices be set for Sabita's two weeks in October? *Choose one.*

- **A.** Leave it on, and send its messages to a caretaker
- **B.** Leave it on, and let only its urgent messages through
- **C.** Leave it on, and hold all its messages until the return
- **D.** Pause it, and switch it on again on the day of the return

**20.** At 14:02 all nine meters report a stop within one minute. Each gives the reason "no power line". What should the worker send? *Choose one.*

- **A.** Nine alerts, one to the caretaker of each plant
- **B.** No alert, and one line in the next morning's brief
- **C.** One alert to Sabita that names all nine plants
- **D.** One alert to Sabita now, and one at the restart

**21.** June cost Jharana $41 for the work on Sabita's plants. Four changes are possible:

```text
Work                      Change                              Cost in June   After
meter says "all fine"     code closes it, without a model     $16            $0
morning power report      send it on Mondays only             $12            $2
bills and notices         one run on Mondays, not one each    $9             $2
reports of a stop         one run an hour, not one each       $4             $1
```

Which TWO changes together keep such a month within the plan, and do no harm? *Choose two.*

- **A.** Handle the reports of a stop once an hour
- **B.** Let code close the reports that say "all fine"
- **C.** Handle the bills and notices on Mondays
- **D.** Send the power report on Mondays only

#### Single questions

**22.** A worker in Serowe reads reports about water wells. Its golden set has 40 open and 10 held-out cases. It failed three of the held-out ones. The founder showed these three, with the right answers, to the coding agent, which then improved the prompt. Now all ten pass. An engineer can write new cases. Which TWO steps come next? *Choose two.*

- **A.** Put the old prompt back, and test it again
- **B.** Report ten of ten as the score of the worker
- **C.** Get three new held-out cases from the engineer
- **D.** Move the three cases to the open ones

**23.** A startup in Windhoek serves 900 opticians. It orders their glasses from one laboratory, which returns an order number at once. When glasses are ready, the laboratory calls the startup's webhook. Its computer fills in the order number, and its staff type the company by hand. Today a call came with a valid signature.

```text
The laboratory's call     order L-882, company 44, glasses ready
The startup's own record  order L-882, company 31, sent on 3 May
```

Whom should the product tell that the glasses are ready? *Choose one.*

- **A.** Both companies
- **B.** Company 44
- **C.** Company 31
- **D.** Neither of them

**24.** A founder in Valmiera sells spare parts for old radios. The coding agent changes about 50 files a day, and the founder reads the diff in the evening. The agent also proposes new prices in `prices.csv`. The live shop reads this file every five minutes. All other files go live only when the founder publishes them. How should the permissions be set? *Choose one.*

- **A.** Changes to `prices.csv` ask first, and all others run alone
- **B.** All changes ask first, and the founder answers during the day
- **C.** All changes run alone, and the founder reads them in the evening
- **D.** The agent can't open `prices.csv`, and all other files are free

**25.** Two laundries in Swakopmund use the same product. Hileni worked for the first one, and her phone number was linked there. On 31 May this laundry removed her. On 1 June she accepted the second laundry's invitation in the web app. Now she writes to the worker from the same number: "What was delivered yesterday?" What should the worker do? *Choose one.*

- **A.** Tell her how to link her number in the web app
- **B.** Ask her which of the two laundries she means
- **C.** Show her the deliveries of the second laundry
- **D.** Show her the deliveries of the first laundry

#### Case 4: Money back for a bus ticket

> Mirta's startup in Encarnacion, Paraguay, answers refund requests for three bus companies, when a bus is cancelled. A passenger writes an email with a ticket number. The AI Worker looks up the journey, works out the refund and answers with a letter. The letter names the passenger, the date, the route and the sum. Every letter has the same long legal text, in Spanish and in Guarani.
>
> Claude Code writes the product's code and its tests. Since January, the largest company has a new refund rule, and Mirta copied it into the spec, word for word. The company's clerk has kept last year's 400 refunds, with their tickets.
>
> For Claude Code, Mirta has a guide of four lines on sums of money. For example, a sum has no decimals, and is rounded down to full hundreds. Nearly every task in the code has to do with a sum.
>
> **Constraints**
>
> 1. The law fixes the text of the letter, and nothing in it may be left out.
> 2. The money always goes back to the card that paid. The code allows no other way.
> 3. Ticket numbers run in order, seat by seat. Each buyer leaves an email address with the bus company.

**26.** Mirta opens about ten sessions a day with Claude Code. Where should the guide on sums of money stand? *Choose one.*

- **A.** In a hook, which runs each time a file is changed
- **B.** In `CLAUDE.md`, next to what the company does
- **C.** In a prompt, which Mirta pastes when a task needs it
- **D.** In a skill, with a description that names money

**27.** The code for the largest company is finished, and all its tests pass. What should Mirta do before the first real refund? *Choose one.*

- **A.** Ask the company's clerk to go through the spec once more
- **B.** Work out twenty cases from the spec herself, and run them
- **C.** Run the code on the clerk's 400 refunds, and compare the sums
- **D.** Let a second AI read the tests, and look for weak ones

**28.** Mirta wants a letter to cost less. This is one job today:

```text
Model calls for one letter            4
Input tokens in each call             6,000
Output tokens in each call            1,500
Price of 1 million input tokens       $2
Price of 1 million output tokens      $10
```

Which change saves the most, and is allowed? *Choose one.*

- **A.** Write the letter at half its length, with half the output tokens
- **B.** Shorten the instructions, so that each call has 2,000 tokens less
- **C.** Save one of the four calls, by reading journey and fare together
- **D.** Use a model at half the price for one of the four calls

**29.** Anybody can write to the address for refunds. Mirta has one day before the first real passengers write. What should she change? *Choose one.*

- **A.** Ask for the seat and the route, next to the ticket number
- **B.** Send each letter only to the address that the buyer left
- **C.** Let a second model look for hidden orders in each email
- **D.** Approve each refund herself, before the money goes back

#### Single questions

**30.** A startup in Newport sells rotas to care homes. A buyer asks how soon support answers. The team works from 8 to 17 o'clock, and the buyer's staff plan the rotas in the same hours. These are all the calls of the last half year:

```text
When the call came        Calls   Slowest answer
Between 8 and 17 o'clock  40      3.5 hours
In the evening or night   6       15 hours
```

What should the startup promise? *Choose one.*

- **A.** Four hours, counted between 8 and 17 o'clock
- **B.** Fifteen hours, as that was the slowest answer
- **C.** Four hours, at any time of the day or night
- **D.** No fixed time, until a full year is measured

**31.** A startup in Erdenet wants to hire a second trainer in April, for $3,000 a month. The financial model has three scenarios, and it is now the end of March:

```text
Customers        Jan   Feb   Mar   Lowest cash this year
Slow             10    12    14    $4,000
Expected         14    18    23    $31,000
Fast             18    25    34    $55,000
What happened    11    12    13
```

Should the founder hire in April? *Choose one.*

- **A.** Yes, as a second trainer brings the growth back
- **B.** Not yet, as the fast scenario is still far away
- **C.** Yes, as the expected scenario leaves $31,000
- **D.** Not yet, as the company follows the slow scenario

**32.** A startup in St. Gallen makes solar statements for blocks of flats. Each month, a Workflow (1) reads the meters, (2) writes the statement, (3) mails it to the flats, and (4) takes the money from the block's account. By law, the statement must name the right account. A meter shows only today's reading. For one block, step 4 has failed three times, as the account number is wrong. The manager gets the right one in two days. What should the Workflow do? *Choose one.*

- **A.** Wait for the new number, and then repeat only step 4
- **B.** Wait for the new number, and then go on from step 2
- **C.** Try step 4 again each hour, until the bank accepts it
- **D.** Wait for the new number, and then start with step 1

**33.** A startup in Rubavu sells a worker to motorbike garages. Every hour it prepares orders for parts. It calls its model by the name "steady-latest". On Monday, the provider put a new version behind this name. All of the startup's tests were run on the old version, which can still be called by its date. The new one seems to work. What should the startup do first? *Choose one.*

- **A.** Compare this week's orders with last week's
- **B.** Run all the tests on the new version
- **C.** Call the old version again, by its date
- **D.** Move the orders to a second provider

**34.** A worker in Taichung makes cutting plans for furniture makers. A plan takes 25 minutes of work inside the customer's conversation. In this time, customers ask short questions about other orders. The conversation handles one message at a time, so they wait up to 25 minutes. What should change? *Choose one.*

- **A.** The conversation handles new messages while the plan runs
- **B.** The worker first says that it will answer after the plan
- **C.** The plan runs in a Workflow, beside the conversation
- **D.** The customer opens a second conversation for the questions

#### Case 5: Between two flights

> Sonrisa Sur, in San José, Costa Rica, plans dental trips for patients from abroad. Coordinators at 25 clinics use its connector in their AI app, with the patient on the phone. A plan has three to nine visits, with days to heal between them. The patient then buys flights that can't be returned.
>
> Dr. Solano, the startup's expert, has approved 40 rules on healing times. The tool `make_plan` finds free hours of chairs and dentists, and puts the visits into them. The answer opens as a calendar, on which the coordinator can move a visit with the mouse. Patients try about ten other dates. For each date, the coordinator asks the AI app what hotels cost then. When the patient is content, the coordinator saves the plan. Another tool, `get_plan`, reads a saved plan.
>
> **Constraints**
>
> 1. A saved plan binds the clinic, so the server checks every date once more when it is saved.
> 2. No plan may be made before the patient has answered three questions about illnesses and medicines.
> 3. Only the treating dentist may see these answers. The contract keeps them from coordinators and from every AI model.

**35.** Coordinators often ask why two visits are so far apart. Where should Dr. Solano's rules go in the connector? *Choose one.*

- **A.** In a shared skill, which the AI app loads for every new plan
- **B.** In the code of `make_plan`, which also names the rule for each gap
- **C.** In a resource, which the AI app's model reads before a plan
- **D.** In the description of `make_plan`, where the model sees them

**36.** A coordinator moves the second visit on the calendar, and then asks about hotels. The AI app answers for the date before the move. What should change? *Choose one.*

- **A.** The coordinator saves the plan after each of the moves
- **B.** The moves are made in the chat, and the calendar shows them
- **C.** The calendar tells the model about each move at once
- **D.** The model reads the saved plan before each answer

**37.** A travel agency books the hotels for all patients of three clinics. Its staff work with an agent of their own, which is an MCP client. They want to read the saved plans of these clinics, and the patients have agreed. A saved plan shows only a name, an area for the hotel and the dates. What should Sonrisa Sur offer? *Choose one.*

- **A.** A plugin for the agency's agent, with a skill about the plans
- **B.** HTTP endpoints for the agency, with one API key for each clinic
- **C.** A second MCP server, with the tools that an agency needs
- **D.** The present server, with viewer accounts that the clinics give

**38.** A coordinator asks for a plan for a new patient, who is on the phone. How should `make_plan` get the three answers that it needs? *Choose one.*

- **A.** The model asks the three questions, and passes the answers on
- **B.** It makes the plan now, and the dentist asks at the first visit
- **C.** It pauses, and the patient gets a link to a private page
- **D.** It pauses, and the coordinator fills in a form in the chat

#### Single questions

**39.** A founder in Ventspils was away for a week. The partner phoned nine times about refunds. A written rule lets the partner decide each of these cases alone. The partner knows it, and proposed the right answer every time. The founder said yes each time, within five minutes. What should change before the next week away? *Choose one.*

- **A.** The rule for refunds gets more cases and examples
- **B.** The founder gives no more answers to such calls
- **C.** A second person is named who can decide on refunds
- **D.** An AI Worker takes over the refunds, with a limit

**40.** A worker in Puntarenas, Costa Rica, prepares kayak tours. The founder lists what its tools do. After a crash, the worker may run the last tool again.

```text
set_seat       writes "seat 4: Ana"; a seat has room for one name
add_lunch      reads the number of lunches, and saves it with Ana's added
charge_card    sends the bank a new key at each run; the bank drops a
               payment when it knows the key
mail_captain   sends a mail with a saved key; the mail service
               drops a mail when it knows the key
```

Which TWO tools must be changed? *Choose two.*

- **A.** `charge_card`
- **B.** `add_lunch`
- **C.** `mail_captain`
- **D.** `set_seat`

**41.** A startup in Choibalsan plans the trips of vets. Its target is that 45 percent of all practices still use it 30 days after they start. On 20 July, the founder looks at the numbers:

```text
Started            Practices   Used it again so far
1 to 20 June       18          9, all around day 30
5 to 19 July       12          3, all in their first week
```

What should the report say about the target? *Choose one.*

- **A.** 9 of 18, so the target is met
- **B.** 12 of 18, so the target is met
- **C.** 12 of 30, so the target is missed
- **D.** 9 of 30, so the target is missed

**42.** A startup in Villarrica tested posts in a group for bakers. The hypothesis was six requests for a demo, and 15 came. Bringing in one bakery takes the only trainer two weeks. Ten bakeries are already waiting for their start. Bakers who had to wait more than two months never signed. What should the founder do with this channel? *Choose one.*

- **A.** Repeat the same posts, to see if the result holds
- **B.** Post in two more groups, as it brought more than planned
- **C.** Raise the price a little, so that fewer bakers ask
- **D.** Pause it until the trainer has worked through the list

#### Case 6: Boards, beams and binding offers

> Medvila, a startup in Siauliai, sells a worker to a chain of furniture workshops in Lithuania. About 70 sawmills send price lists. Each has its own layout, which changes several times a year, and up to 4,000 rows. The worker compares the lists and picks a mill.
>
> The mill then sends a binding offer of about 12 pages. Every order uses only the figures from this offer, which code reads from its fixed form. An offer with an unusual term never reaches a manager, because code sends it back. The manager approves the order, and the worker sends it a few hours later. In spring, many orders lost a day. Managers called the office first, to ask what was wrong with their usual mill.
>
> **Constraints**
>
> 1. A workshop manager may approve up to 3,000 euros for their own workshop. A regional manager may approve up to 10,000 euros for every workshop in the region. Nobody else may approve.
> 2. The worker checks the approval again at the moment when it sends the order.
> 3. Managers know wood well. They approve on a phone, in a break of a few minutes.

**43.** How should the worker get the figures for the comparison out of the price lists? *Choose one.*

- **A.** A developer writes one small script for each of the mills
- **B.** The model writes code for each list and runs it in a sandbox
- **C.** The model reads each list and writes the prices into a table
- **D.** One fixed script reads every list, reviewed like other code

**44.** A manager opens the item for an order on the phone. What should they see first, above the approve button? *Choose one.*

- **A.** The order, its price, and who approved the last one
- **B.** The order, its price, and why the worker picked this mill
- **C.** The complete offer, page by page, and then the order
- **D.** The order, its price, and each term that isn't as usual

**45.** An order of 2,600 euros for the Siauliai workshop is due at 13:00. The day's log says:

```text
10:05  Rasa, manager in Siauliai, approves order 58, revision 4
11:30  Rasa is now regional manager for the north, Siauliai included
11:30  Siauliai has no workshop manager yet
12:10  offer for order 58 read again: unchanged, still revision 4
13:00  order 58 is due
```

What should the worker do at 13:00? *Choose one.*

- **A.** Ask Rasa for a new approval in the new role
- **B.** Send the order, on the approval from 10:05
- **C.** Keep the order until Siauliai has a manager
- **D.** Refuse the order, and tell the workshop why

#### Single questions

**46.** A connector at a steel plant in Temirtau, Kazakhstan, checks 600 machines in about 40 minutes. The AI app doesn't support Tasks, and it breaks off a tool call after a minute. So `start_check` returns a job number, and the model asks for the status. Engineers also like to ask how far it is.

```text
10:00:05  get_job_status   running, 1 of 600
10:00:11  get_job_status   running, 3 of 600
10:00:17  get_job_status   running, 4 of 600
...       (380 more calls in the same chat)
```

What should be changed? *Choose one.*

- **A.** The status tool goes, and an email comes at the end
- **B.** The check runs inside one call, without a job number
- **C.** The status also says when it is worth asking again
- **D.** The status call waits, and answers when all is done

**47.** A startup in Alytus sells a worker to property managers. From Monday, its model provider asks five times the price. The model of a second provider has passed the tests for the same duty. On Monday, 80 tasks are waiting. In each, the letter is finished, and code sends it when the manager has approved it. What should the startup do on Monday? *Choose one.*

- **A.** Start new tasks on the second provider, and leave the 80 alone
- **B.** Run new tasks on both providers for a week, and then choose
- **C.** Finish the 80 on the first provider, and move the duty after that
- **D.** Move the 80 to the second provider first, from their records

**48.** A startup in Varna looks for lost luggage. Its code asks nine offices in a fixed order, and then a model writes the answer. Each question to an office costs 0.40 euros. An answer is a few free words, such as "went on by ferry, ask the port". Most bags are found after two or three such hints. How should the search run? *Choose one.*

- **A.** A model sorts the offices once, at the start, by the bag's label
- **B.** The code asks all nine offices at once, and the model reads the answers
- **C.** A model reads each answer and picks the next office, up to a cap
- **D.** The code keeps its order, and stops at the first office with the bag

**49.** A startup in Musanze sells a worker to event firms. It has approvals for each role, a separate record for each firm, and a way to forbid a model provider. A wedding photographer who works alone asks for it. They want reminders from their own mail and calendar. They already pay for a general assistant that gives these reminders, and it has missed nothing. What should the startup say? *Choose one.*

- **A.** "With us, you decide which provider sees your mail."
- **B.** "Let us run both on the same week and compare them."
- **C.** "With us, an approval counts only for the text you saw."
- **D.** "For this work, stay with the assistant that you have."

#### Case 7: Brakes, dust and voice notes

> Kabo's startup in Maun, Botswana, looks after the vehicles of eight safari firms. In the evening, a driver describes the day's faults in a voice note. The AI Worker turns it into a work list for the firm's workshop.
>
> The workshop opens at six. Its system starts no work without an accepted list, so mechanics accept each list before they look at the vehicle. If a list turns out wrong or incomplete, they correct the job later.
>
> The drivers speak Setswana and English, often next to a running engine. They also name guests and camps. In tests with a computer's voice, the worker understood 97 of 100 notes. In real use it is 78.
>
> **Constraints**
>
> 1. By contract, a voice note serves only to write its list. It is deleted when the list is accepted.
> 2. A firm pays on the first day of a month for the whole month. A plan can't end before the month does.
> 3. The pilot ends on 30 June. On that day, the firms decide.

**50.** Kabo wants one number that shows how good the lists are. Which one should it be? *Choose one.*

- **A.** Lists that the mechanics accepted without a change
- **B.** Lists that drivers rated with four stars or more
- **C.** Lists that needed no correction later in the job
- **D.** Lists that reached the workshop before it opened

**51.** On 20 June, mechanics complain that lists come after six, and that some parts have the wrong names. Each repair takes a day, and a cycle takes a week. What should Kabo do? *Choose one.*

- **A.** Leave both until July, so that the pilot isn't disturbed
- **B.** Make both changes now, and watch one number for each
- **C.** Change the time first, and the names in the next cycle
- **D.** Ask all eight firms first which of the two matters more

**52.** Kabo needs a better test set for the voice notes. Where should it come from? *Choose one.*

- **A.** A computer's voice, with more words in Setswana
- **B.** Real notes, kept outside the repo until the test is done
- **C.** Drivers who read invented notes aloud beside an engine
- **D.** Real notes, in which names of guests are cut out first

**53.** It is 12 July. Before each list, the server asks the payment service if the firm has paid. Tonight the service doesn't answer. What should the server do? *Choose one.*

- **A.** Write the lists, and put them on a bill of their own later
- **B.** Refuse new lists until the payment service answers again
- **C.** Use the answer that it stored on the first of the month
- **D.** Ask the driver to confirm that the firm has a paid plan

#### Single questions

**54.** A founder in Ijevan invites 60 hotel owners to an evening. The coding agent can write and send mail from the founder's account. Every owner gets the same three sentences, without a name. The founder made the list of addresses. How should the mails go out? *Choose one.*

- **A.** The founder approves text and list, and the agent sends all 60
- **B.** The founder approves text and list, and sends all 60 by hand
- **C.** The founder approves the text, and the agent finds the addresses
- **D.** The founder approves each of the 60 mails before it is sent

**55.** A startup in Kaohsiung orders supplies for ships. Its model bill has nearly doubled in a week. The weekly report shows this.

```text
Activity        Model           Calls last week   This week   Cost this week
Sort mails      Pine            9,000             3,000       $3
Sort mails      Oak (fallback)  0                 6,000       $48
Write orders    Oak             1,000             1,000       $42
```

What should the founder look at first? *Choose one.*

- **A.** If a cheaper model could write the orders
- **B.** Why so many more mails came in this week
- **C.** If Oak could sort mails at a lower price
- **D.** Why Pine didn't take 6,000 of the calls

**56.** A founder in Ciudad del Este sells price updates to pharmacies for 40 dollars a month. The market section says that 800 pharmacies could buy, so the market is 384,000 dollars a year. Now the founder has learned four new things. Which TWO change this number? *Choose two.*

- **A.** 180 of the 800 belong to two chains, which buy only once each
- **B.** A rival has just raised 5 million dollars from investors
- **C.** 90 of the 800 have closed since the list was printed
- **D.** Most owners would like to wait until next year to start

**57.** A startup in Hualien, Taiwan, serves 90 pottery studios through its connector. Every studio spends the whole day in its AI app and is happy with it. The kilns send their readings at night, and by 6 a.m. each studio needs a list of the pots to fire again. Now the first person who comes in asks the AI app for it, and then waits 40 minutes. What should the startup build next? *Choose one.*

- **A.** A chat on its own site, with the same tools as the connector
- **B.** A task with a handle, so that nobody has to watch the chat
- **C.** A screen in the AI app that shows the list as a clear table
- **D.** A nightly job that makes the list and mails it to each studio

#### Case 8: Six telescopes on a farm

> Kokerboom Nights, near Mariental in Namibia, runs six telescopes for astronomers at 40 universities abroad. The worker takes their requests, commands a telescope and collects the pictures, night after night, because clouds come and go. Last year, 97 of 100 requests had the first picture within ten days, and 71 had all of them within three weeks. Each request has its own durable conversation. The stars of this season can be pictured only from 23:00 to 1:00.
>
> Each telescope takes about 50 pictures a night, of 300 MB each. If one breaks, the others take over its work. The farm's line carries 40 GB a day. The astronomers look at small copies first, and then use one picture in five.
>
> **Constraints**
>
> 1. A telescope refuses a command when the start time in it has passed. At 6 a.m., it sends a list of the pictures that it took.
> 2. A request has a fixed price. One picture more than ordered costs nothing extra, and makes the result a little better.
> 3. One request in six aims at the wrong spot in the sky. Only the astronomers can see this, and one picture is enough for it.

**58.** At 23:05 the worker sends a command for a picture at 23:10, and crashes before it saves the answer. It comes back at 00:10, and the sky is clear. What should it do about this picture? *Choose one.*

- **A.** Send the command of 23:10 again, with the key that was saved before
- **B.** Look for it in the telescope's list, and send a new one if it's missing
- **C.** Send a new command now, with a new start time and a new key
- **D.** Leave this time free, and tell the astronomers that one is uncertain

**59.** It is 2 a.m. and cloudy, and a request still needs 20 pictures. When should its conversation wake up next? *Choose one.*

- **A.** At 6:00, to plan with the new forecast
- **B.** In five minutes, and then every five minutes
- **C.** When the weather station reports a clear sky
- **D.** At 23:00, to look at the sky then

**60.** Where should the pictures of a normal night be stored? *Choose one.*

- **A.** All full pictures at the farm, to be sent on request
- **B.** Small copies in Neon, and the full ones in R2 at once
- **C.** All full pictures in R2, as soon as they are taken
- **D.** Small copies in R2, and full ones when they are chosen

**61.** After two nights, 3 of 40 pictures are stored. An astronomer asks in the AI app how the request is going. What should the status tool return? *Choose one.*

- **A.** 3 of 40, and that the aim has been right so far
- **B.** 3 of 40, and links to the copies of these three
- **C.** 3 of 40, and the pictures once all 40 are there
- **D.** 3 of 40, and the likely night of the last picture

**62.** The founders want to promise the universities one thing, and pay money back when they miss it. They want to keep the promise for at least 95 of 100 requests. Which one should they give? *Choose one.*

- **A.** The first picture within ten days
- **B.** Each message answered within a minute
- **C.** Each telescope ready on 99 nights of 100
- **D.** All the pictures within three weeks

#### Single questions

**63.** A founder in Molepolole plans a helper for shops that rent out tents. In ten interviews, nine people said how many hours they lose, and one has no such problem. Two earlier tools for such shops have closed, and the interviews didn't ask about them. The founder now has to design the prop, and has time for one more hour. With whom should they speak again? *Choose one.*

- **A.** The one who has the most tents, and loses the most hours
- **B.** The one who has never had the problem, and told why
- **C.** The one who was a customer of one of these tools
- **D.** The one who has offered to pay for a pilot this week

**64.** A product in Rundu, Namibia, plans charter flights. When a storm closes an airfield, the server sends the event `flight.needs_decision`. Only the duty manager may decide, and this role passes to another person every eight hours. A plan is often started the day before. Who should get the event? *Choose one.*

- **A.** Whoever is the duty manager when the event is sent
- **B.** Whoever was the duty manager when the plan started
- **C.** Whoever started the plan that now needs a decision
- **D.** Everybody in the company who follows its flights

**65.** A startup in Lobatse plans the fuel orders of 30 petrol stations. It works inside FuelBook, the system that they all use. Every ten minutes, the adapter asks FuelBook for the tank of each station. The plan for the day is made at six in the morning, and changes only when a tanker has been at a station. FuelBook can send an app a message about each event. It allows an app 5,000 requests a day. In May, ten more stations will join. What should the founder do? *Choose one.*

- **A.** Buy the next higher limit, for $300 a month
- **B.** Ask every ten minutes, but only for the largest stations
- **C.** Let four of the ten new stations wait for another year
- **D.** Ask once a day, and wait for FuelBook's messages after that

**66.** A startup in Francistown runs a pilot of eight weeks for a bus station. The contract of success says: "20 percent fewer questions at the desk each day." Before the pilot, the station counted 150 questions a day, for whole days only. In week 2, it decides to open the desk only in the mornings. Nobody has counted since the pilot began. What should the founder do? *Choose one.*

- **A.** Agree with the sponsor on a new measure now, in writing
- **B.** Keep the measure, and count only until the desk closes
- **C.** Keep the measure, and explain the change in the verdict
- **D.** Stop the pilot, and start again with eight new weeks

#### Case 9: Letters from the guests

> Kasumi Works, a startup in Kanazawa, sells a worker to small inns in Japan. It sorts the guests' mails, wakes the owner for urgent ones and drafts answers. The model port writes every request into Kasumi's own log. The gateway, through which all requests leave, has a log too. In April, Kasumi stopped the gateway from writing it, to save money. Since then, a job copies Kasumi's own log there every night.
>
> Many inns already use the same general always-on assistant. They say that it notices an urgent mail at night just as well. It doesn't draft answers to guests. In June, its maker writes on its website: 'Drafts in your own style, coming this autumn.'
>
> **Constraints**
>
> 1. The Hoshina inns forbid the provider Delta. The other customers allow it.
> 2. A member of staff reads every draft from start to end before it goes out. This takes two minutes, whatever model wrote it, and a minute of staff time costs $0.20.
> 3. One invented fact in the tests, such as a price or a free room, rules a model out.

**67.** Hoshina's lawyer asks if Delta received any of their guests' data on 14 May. Kasumi looks at that day:

```text
Requests on 14 May                  Own log   Log at the gateway
Hoshina, sent to Cedar              118       118
Hoshina, sent to Delta              0         0
Hoshina, for Delta, refused         3         3
all other inns, sent to Delta       240       240
```

What should Kasumi answer? *Choose one.*

- **A.** "We can't say before we have traced three calls to Delta."
- **B.** "No. Two separate logs show the same numbers for that day."
- **C.** "No. Delta is switched off in the settings for your inns."
- **D.** "Our own log shows none, but no second record confirms it."

**68.** Four models each wrote the same 1,000 drafts, and staff read them all. The results:

```text
Model    Cost of the    Drafts      Invented
         model calls    accepted    facts
Aki      $4             900         0
Fuyu     $60            950         0
Haru     $1             600         0
Natsu    $2             940         1
```

Which model should write the drafts, if the cost for each accepted draft decides? *Choose one.*

- **A.** Aki, with 900 accepted drafts
- **B.** Natsu, with 940 accepted drafts
- **C.** Fuyu, with 950 accepted drafts
- **D.** Haru, with 600 accepted drafts

**69.** It is still June. An inn that has the assistant is full in July and August, and quiet for the rest of the year. It can leave Kasumi at the end of any month. It asks whether it should pay for Kasumi's drafts, or wait for the assistant's. What should Kasumi answer? *Choose one.*

- **A.** "Start with us now, because a general assistant can't learn your inn's own style."
- **B.** "Let us run both products on the same mails this week, and then decide."
- **C.** "Wait for the assistant's drafts, and then try both products on the same mails."
- **D.** "Start with us now, and compare the two products again when both can write drafts."

#### Single questions

**70.** A connector in Sofia works out the price of moving house. The tool `get_price` needs the floor of the flat, as a required number. In 31 of 40 calls the model sent 0, although the customers had said nothing about a floor. Two thirds of these customers live higher up, and the price was too low. What should be changed? *Choose one.*

- **A.** The field stays required, and gets a list of the floors from 0 to 30
- **B.** The field takes "unknown", and the tool then asks for the floor
- **C.** The field becomes optional, and the tool then counts on floor 0
- **D.** The field stays required, and its description says "never guess"

**71.** A startup in Salzburg sells a worker to dentists. One dentist no longer wants to approve everything and will give a standing grant for one kind of action. The startup has written down what can go wrong:

```text
Action                          Times a week   Worst result of a mistake
remind patients by text         60             a treatment is shown to a stranger
order gloves, up to 40 euros    6              the box goes back, free of charge
change the hours on the web     1              patients stand before a closed door
send cost forms to insurers     9              a formal check of the practice
```

Which action should the grant cover? *Choose one.*

- **A.** Reminding patients by text
- **B.** Sending cost forms to insurers
- **C.** Ordering gloves up to 40 euros
- **D.** Changing the hours on the web

**72.** A language school in Astana uses a startup's worker to place new learners. One lesson in its memory says: "Who can write a letter starts in group 3." It rests on 40 past placements, and it names nobody. Two of these learners now ask the school to delete their data, and their records are erased. What should happen to the lesson? *Choose one.*

- **A.** It is taken out, as part of its evidence has been erased
- **B.** It stays, with a copy of the two records as its evidence
- **C.** It stays, and its list of sources loses the two records
- **D.** It becomes a candidate again, until a dream proposes it

**73.** A startup in Biratnagar sells a worker to building firms. Every month, each site needs a safety form on the city's website. The form has 12 fields, and most of the work is finding the numbers. The city gives an account to each licensed engineer, and its terms let nobody else work in it. Firms can't get accounts. How should the form get there? *Choose one.*

- **A.** The worker signs in for the engineer, with a password from the vault
- **B.** The worker prepares the 12 fields, and the engineer enters them
- **C.** The worker sends the form by itself, once the engineer has approved it
- **D.** The engineer signs in, and then the worker fills in the open form

#### Case 10: Paper, ink and press

> Anahit ran a printing press in Yerevan, Armenia, for twenty years. With Davit, who builds software, she sells an AI Worker to 60 small print shops. It works inside PressDesk, the system that all these shops use, and is sold in its marketplace.
>
> It has 40 checks from the public printing standard. The standard changes twice a year, and each time Davit needs two weeks. The other 300 checks are hard cases, from shops' corrections. Each month brings ten more, and shops stay because of them.
>
> PressDesk deletes a job after a year, but people often order the same print again after three. So 22 shops have asked in writing for records of the startup's own. They have no other complaint.
>
> Half of the shops have presses that dry ink with light. Anahit has never worked on one. All small print shops in the country buy from one paper seller. In spring, all of them came to the founders' evening there.
>
> **Constraints**
>
> 1. At 20 written requests for records of their own, the founders decide if they leave PressDesk.
> 2. PressDesk allows an app to keep copies of jobs, if the shop agrees.
> 3. Anahit decides alone about the rules of the work, and Davit about the code.

**74.** The limit in the founders' plan is reached. What should they decide? *Choose one.*

- **A.** Stay in PressDesk, and store the old jobs beside it
- **B.** Move all the shops, and end the adapter to PressDesk
- **C.** Stay in PressDesk, and set the limit to 40 requests
- **D.** Move the 22 shops to a new system of the startup's own

**75.** PressDesk makes an offer. All its 900 shops, in many countries, would get the product under PressDesk's name, and PressDesk would do all the support for them. It pays $9 a shop each month. Today, 60 shops pay $25 a month. What should the founders answer? *Choose one.*

- **A.** No, because no new hard cases would come in
- **B.** No, because $9 is much less than the $25 of today
- **C.** Yes, because 900 shops bring more hard cases than 60
- **D.** Yes, for one year, to learn what the other shops need

**76.** From June, PressDesk will check each file against the printing standard, free of charge. An app can read the result. What should the founders do with their own 40 checks? *Choose one.*

- **A.** Give them away, and charge only for the rest
- **B.** Keep them, and halve the price of the product
- **C.** Keep them, and make them better than PressDesk's
- **D.** End them, and read PressDesk's result instead

**77.** Ten shops whose presses dry ink with light correct one of Anahit's rules. The shops with older presses are content with it, and the others haven't used it yet. How should the pair get the right rule for these presses? *Choose one.*

- **A.** From a printer on such presses, for a rule of their own
- **B.** From Anahit, who decides alone about the rules
- **C.** From the ten shops, by changing the rule for all 60
- **D.** From Davit, who compares both versions on old files

**78.** In the spring quarter, 12 new shops bought the product in the marketplace. The founders asked each one, "Where did you first hear of us?"

```text
First heard of us                    Shops   We spent
At our evening at the paper seller   8       $700
From another shop                    3       nothing
In our paid place in the marketplace 1       $500
```

Where should next quarter's $700 go? *Choose one.*

- **A.** Into a free month for each shop that brings another
- **B.** Into the paid place in the marketplace, as before
- **C.** Into a second place, on the site of the paper seller
- **D.** Into another evening of theirs at the paper seller

#### Single questions

**79.** A startup in Ciudad Quesada, Costa Rica, plans the collection of milk. It wants to promise its dairies that the product is back 45 minutes after a fault begins. This is the last drill.

```text
Step                                            Minutes
A dairy phones, and the founder hears of it     25
The partner waits for access to the database    15
Restore the data to a new branch                5
Check the restored data by hand                 15
Point the product to the new branch             5
```

The founders can make one change before they give the promise. Which one is enough? *Choose one.*

- **A.** An alert that fires three minutes after a fault begins
- **B.** A script that checks the restored data in three minutes
- **C.** A switch to the new branch that takes only one minute
- **D.** Access for the partner, which is set up before a fault

**80.** A startup in Vienna sells a worker that warns theatres when a rehearsal room is booked twice. It has one week left before it decides whether more theatres get the duty. So far, the score is:

```text
Labelled days                     30
Double bookings in those days     0
Alerts sent                       0
Alerts on the second provider     0
```

What should the startup run in this week? *Choose one.*

- **A.** One live week in a new theatre, with a person beside it
- **B.** Thirty more days from the theatre's real calendar
- **C.** The same thirty days, three times on each provider
- **D.** Days with double bookings, written by someone else

**81.** A founder in Bauska tests a prop with five drivers of library vans. It shows the next stops on a phone. All five find their stops in under a minute. Then each one copies the list onto paper. The road runs through a forest for most of the day, and there the phones have no signal. What should the next version test? *Choose one.*

- **A.** A sound on the phone shortly before each stop
- **B.** The same screen, with five drivers from a city
- **C.** A list that is printed before the van leaves
- **D.** A screen with larger letters and fewer buttons

**82.** A startup in Shymkent, Kazakhstan, sends 12,000 meter readings to the city every night, through a queue. The city's service takes four a second. On a normal night, one reading in ten fails and has to be sent a second time. All must be there by 6:00. The readings are taken at the start, and the city refuses those that are more than 75 minutes old at 6:00. When should the Cron Trigger start the work? *Choose one.*

- **A.** At 5:10
- **B.** At 5:00
- **C.** At 4:30
- **D.** At 5:30

#### Case 11: No heat on the ninth floor

> Jyly Habar, in Karaganda, Kazakhstan, works for nine companies that manage blocks of flats. Residents write when their heating fails. The worker sorts each message as urgent or normal, and calls a crew for the urgent ones. Each company's crews and their days are in its settings, which its manager changes on a page.
>
> On most nights, about 100 messages an hour come in. In a hard frost it is 3,000 an hour, and each one must be sorted within ten minutes. The main model, A, takes 1,200 an hour at most.
>
> Dispatchers at the companies correct the worker's mistakes. Every week, a dream reads these corrections and proposes lessons. A lesson that passes the gate goes into the worker's memory.
>
> **Constraints**
>
> 1. By contract, residents' messages may go only to models A and B. At least 90 of 100 must be sorted right.
> 2. Every month, the companies publish on their own sites how many repairs and cold days each house had.

**83.** These are the results on the golden set for sorting, and the most that each provider takes.

```text
Model   Right of 100   Cost of 1,000   Messages an hour
A       96             $4              1,200
B       92             $6              6,000
C       97             $2              9,000
```

Which model should sort the messages in a night of hard frost? *Choose one.*

- **A.** Model C for all messages
- **B.** Model A, and C for the rest
- **C.** Model A for all messages
- **D.** Model B for all messages

**84.** The companies also want a monthly report in good prose. Its input is a table from Neon: the address of each house, its repairs and its cold days. For reports, C writes best and costs least. Where should the startup send this work, and in what form? *Choose one.*

- **A.** To A, as with the messages
- **B.** To B, with the table as it is
- **C.** To C, after a filter has masked it
- **D.** To C, with the table as it is

**85.** For three months, the dispatchers of one company have made the same correction every Sunday. The worker calls crew 1, and they send crew 2. The dream proposes a lesson: "On Sundays, call crew 2." What should happen to it? *Choose one.*

- **A.** The manager gets it, as a change to the settings
- **B.** The gate tests it, as a lesson for all companies
- **C.** Nobody uses it, as crews are no matter for a dream
- **D.** The gate tests it, as a lesson for this company

**86.** It is October, and the first hard frost usually comes in December. Before that, the founders have ten days for repairs.

```text
Finding                                                      Days
1  The worker sorts at most 400 messages an hour             6
2  The model's name is fixed in the code in 14 places        4
3  The monthly report fails at times, and is started again   3
4  The settings page accepts a phone number with a mistake   2
```

Which findings should they repair before the frost? *Choose one.*

- **A.** 2, 3 and 4
- **B.** 1 and 3
- **C.** 1 and 2
- **D.** 1 and 4

#### Single questions

**87.** A startup in Cesis makes hiking reports for tour guides, and has 100 customers. Each report carries the startup's name. Last year, 40 new customers first saw it on such a report. A new customer brings a contribution of $600 over its whole time. Some guides now want reports without the name. What is the lowest extra price at which the startup loses nothing? *Choose one.*

- **A.** $20 a month
- **B.** $5 a month
- **C.** $240 a month
- **D.** $50 a month

**88.** A startup in Lausanne checks payslips. Its Worker keeps these four things in variables outside the request handler. Cloudflare runs many copies of the Worker, and stops them at any time.

```text
cantons      the 26 cantons and their codes, written in the source
rateOfDay    today's euro rate with its date, fetched if it is missing or old
drafts       half-checked payslips, by customer
checksUsed   how many free checks each customer has used today
```

Which TWO must get a store of their own? *Choose two.*

- **A.** `cantons`
- **B.** `drafts`
- **C.** `rateOfDay`
- **D.** `checksUsed`

**89.** A startup in Loja sells a worker to printing houses. A contract says: "Payment 10 working days after the paper is accepted. The day of acceptance doesn't count." The worker has these dates:

```text
Tuesday 3 March    paper arrives
Thursday 5 March   paper accepted
Monday 9 March     public holiday in the firm's calendar
Invoice            "to be paid by 17 March"
```

Saturdays and Sundays are free. Which date should the worker put on the task? *Choose one.*

- **A.** Thursday 19 March
- **B.** Wednesday 18 March
- **C.** Friday 20 March
- **D.** Tuesday 17 March

**90.** A founding pair in Gyumri writes diet plans for sports clubs. Their review contract names four checks that each plan must pass. Anything else can wait for the worker's next version. Today a plan passes the four checks. The reviewer finds two sentences too dry, and wants to reject it. The club expects it tonight. What should happen to the plan? *Choose one.*

- **A.** The builder rewrites the two sentences, and sends it
- **B.** It waits until both founders have changed the contract
- **C.** It goes back to the worker, until the reviewer is content
- **D.** It goes out tonight, with both sentences as they are

#### Case 12: Rides to the clinic

> Rhian's startup in Aberystwyth, Wales, plans rides that volunteers give to patients. Four councils pay for it. North's contract runs until 2030, and the others end this year. A cheaper rival already sends the cost of rides into the councils' accounts.
>
> Two patients often share a car, so a record names both, with notes on their health.
>
> Only Rhian speaks Welsh. Owain does the daily work, and has five free hours a week. Councils take offers from nobody but the founder.
>
> Until April, Rhian phoned the volunteers every month in English, which took four hours. Now an AI Worker phones. In April 44 offered a day, in July only 27. Those who stopped miss the talk. Rhian has no free hour any more.
>
> The bus firm in South holds a security certificate. Last year it won a bid together with a smaller firm that had none.
>
> **Constraints**
>
> 1. By contract, only a council answers patients who ask about their data. The startup passes such a request on within two days, with all that it holds.
> 2. A fifth council takes bids until 20 October. Each bid needs a security certificate on that day, or it is thrown out. The rules are the same as last year.

**91.** A patient writes to the startup and wants a copy of everything it holds about them. Which TWO steps are right? *Choose two.*

- **A.** Mark what belongs to other patients in these records
- **B.** Pass the request on, with the records of their rides
- **C.** Take the notes on health out of the records first
- **D.** Send the patient a copy, without the other patients

**92.** It is 1 October. The startup's controls are ready, but the certificate takes five weeks. How should Rhian try to win the fifth council? *Choose one.*

- **A.** Bid alone, and add proof for each of the controls
- **B.** Leave this one out, and be ready for the next bid
- **C.** Bid alone, and give the date on which it will come
- **D.** Bid together with the bus firm in South

**93.** Rhian lists her work, with the hours that each kind takes in a month. She can hand over one part this month:

```text
Work                          Hours   How it goes today
Paying the drivers' petrol    4       Done on the 25th, and due on the 30th
Reports to the councils       2       Done on the 5th, and due on the 10th
Reading new Welsh messages    1       Done each evening, for rides two days later
Talks with new councils       4       Two councils have waited since May
```

What should leave her desk first? *Choose one.*

- **A.** The reports, to a schedule that starts them each month
- **B.** The petrol, to Owain, with a list of the drivers
- **C.** The talks with new councils, to Owain, with a guide
- **D.** The Welsh messages, to a translator under contract

**94.** What should change about the monthly phone calls to the volunteers? *Choose one.*

- **A.** The AI Worker sends a text, which takes a volunteer less time
- **B.** Rhian phones again, because the volunteers know her best
- **C.** The AI Worker goes on, with friendlier words and more time
- **D.** Owain phones, with a short note on each volunteer

**95.** The rival now writes to all four councils. Rhian looks at how each one uses the product:

```text
Council   Sign-ins a week   What the council does with it
North     210               Staff read the day's plan on the screen
East      12                The clinic's bookings start each ride
South     35                A bus firm fills its seats from our daily file
West      140               Its accounts take each ride's cost from our file
```

Which council can the rival win most easily this year? *Choose one.*

- **A.** West
- **B.** South
- **C.** North
- **D.** East

#### Single questions

**96.** A startup in Gabrovo, Bulgaria, mixes colours for textile mills. Release 6 runs as a canary on one job in ten. The founders wrote down before: "We compare after 100 canary jobs. A colour that could harm people ends the canary at once." After 30 jobs, 4 mixes were corrected (13 percent). With release 5, it was 27 of 270 (10 percent). All of them were wrong shades, found before use. What should happen now? *Choose one.*

- **A.** Release 5 comes back for all jobs right away
- **B.** The canary goes on until it has done 100 jobs
- **C.** The canary gets half of all jobs from now on
- **D.** Release 6 goes back to the gate for a new test

**97.** A startup in Vanadzor writes reports for two dairies. The platform costs $500 a month, for two customers as for one. The founder shares this sum equally between them. The reviewer is paid by the report. The second dairy will leave if its price goes up.

```text
A month                    Dairy 1   Dairy 2
Price                      $900      $400
Model calls and review     $300      $220
Half of the platform       $250      $250
Left                       $350      -$70
```

What should the founder do about the second dairy? *Choose one.*

- **A.** Keep it, and ask the first dairy for $70 more a month
- **B.** Ask for $70 more, and end the contract if it says no
- **C.** Keep it, as the company would earn $180 less without it
- **D.** End the contract, as it loses the company $70 a month

**98.** A startup in Limon, Costa Rica, works out late fees for lorries at the port. Version 4 of the expert's rule 8 brought in a mistake. Version 5 takes it out again, and is otherwise the same as version 3. New versions reach the port's terminals on different days. These are four decisions from the case files.

```text
Lorry   Arrived   Decided on   Rule used            Later record
L-1     6 May     6 May        rule 8, version 3    none
L-2     3 May     8 May        rule 8, version 4    fee sent to the haulier
L-3     7 May     7 May        rule 8, version 4    new fee, version 5
L-4     8 May     8 May        rule 9, version 4    fee sent to the haulier
```

Which fee must still be worked out again? *Choose one.*

- **A.** L-1
- **B.** L-4
- **C.** L-2
- **D.** L-3

**99.** A startup in Bangor helps piano teachers to plan their lessons. Of twelve teachers, eleven keep their lists in a spreadsheet of their own. Nine use ChatGPT or Claude every day, and each has added two helpers there this year. One uses LessonBook, which has an API and a busy marketplace. Where should the startup reach teachers first? *Choose one.*

- **A.** In music shops, with a printed leaflet
- **B.** In LessonBook's marketplace, with an adapter
- **C.** On its own website, with paid adverts
- **D.** In the AI apps' directories, with a connector

**100.** A ski shop in Davos has a connector. Its tool `get_service_price` returns only the service and a price, such as 79. The shop's prices are right. Opening hours come from another tool, which the AI app didn't call in the third chat.

```text
"The app said 79. At the desk it was 94, because of my edges."
"The app said 79 when I asked in October. Now it is 85."
"The app said that you open on Sundays. You were closed."
```

Which TWO facts should the answer of `get_service_price` gain? *Choose two.*

- **A.** The last day on which the price is valid
- **B.** The way in which the price was worked out
- **C.** The opening hours of the shop for this week
- **D.** What work is included at this price

#### Case 13: What the stamp still shows

> Unruh, in Biel, Switzerland, helps 70 small workshops that repair old watches. Its connector searches 3,000 service sheets from the makers Varin, Orsat, Lenz and Kaeser. Each sheet is about one type of movement. The type's number, such as 7-1142-08, is stamped into the metal. In one watch of three, some of its digits are worn away. About 800 numbers begin with 7-1 and end with -08. Each sheet also describes the parts of its type. The wrong oil can ruin a movement.
>
> The search also covers each workshop's own notes, and 90 rules by Reto, the startup's expert. Reto has approved all of them.
>
> **Constraints**
>
> 1. The maker Varin lets a workshop read its sheets and methods only after an approval. 30 workshops have it now, and the list changes every month.
> 2. Unruh's insurance pays for damage only if Reto's rules were followed. So every workshop has agreed in writing that they go before its own notes.
> 3. Varin changes its way of opening a case about twice a year. The old way then damages the new seals.

**101.** A watchmaker can still read this much of a number: 7-1???-08. They also write two sentences about an unusual lever. What should the search do? *Choose one.*

- **A.** Look by meaning for sheets that describe such a lever
- **B.** Look by words for a sheet with this number as it stands
- **C.** List the types whose numbers fit the digits that are left
- **D.** Say that no document answers this, and ask for a photo

**102.** Unruh tests the search before each change. The 40 test questions all come from the sheets, and the search finds the right passage for 39 of them. In the workshops, it now and then names the wrong oil. All these watches came from the maker Tavel, and each answer quoted a real sheet. What should be added to the test? *Choose one.*

- **A.** A check that each answer names its sheet
- **B.** Questions that the sheets can't answer
- **C.** The failed question, in other wordings
- **D.** Questions about the most common types

**103.** Varin wants its method for the case to guide the AI apps of the workshops, step by step. How should Unruh deliver it? *Choose one.*

- **A.** As a skill on the server, listed only for approved workshops
- **B.** As a text that 30 workshops copy into skills of their own
- **C.** As a new part of the shared skill that every workshop gets
- **D.** As a plugin, which each of the approved workshops installs

**104.** A watchmaker asks which oil to use for a watch from 1962. The search brings three passages.

```text
Source                        Passage
Reto's rule 31, version 4     Watches made from 1950 on: thin oil
The workshop's own note       Type 3-0207-02: medium oil, runs well
Maker's sheet, 3-0207-02      Oil the wheels every five years
```

The movement is of type 3-0207-02. What should the worker answer? *Choose one.*

- **A.** Thin oil, as the expert's approved rule says
- **B.** Both oils, and that the watchmaker must choose
- **C.** No oil, as the maker's sheet doesn't name one
- **D.** Medium oil, as the workshop's own note says

#### Single questions

**105.** A startup in Pembroke tells surfers when a beach is safe. The live page uses a copy of the tides that is loaded each night. One test asks the tide service directly. The agent has tried to repair this test four times today, each time with new code. Each time it ended like this:

```text
FAIL  tides.test.ts > loads tomorrow's tides
Expected: 4 tides
Received: 503 Service Unavailable
          "Planned repairs until 18:00"
Yesterday, 17:10: PASS
```

What should the founder do? *Choose one.*

- **A.** Take back the changes, and run the test tonight
- **B.** Let the code ask three times before it reports a fault
- **C.** Start a new session, and give the agent this output
- **D.** Commit the changes, and mark this test as skipped

**106.** A startup in Uji sells a worker to tea merchants. About 4,000 stock movements a day reach its queue. Goods go out and come back, so a tea can look scarce at 11:00 and be plentiful at 15:00. The merchant sends one order to the growers each day, at 17:00. Every run costs a model call. When should the duty that prepares this order wake up? *Choose one.*

- **A.** When a tea falls below its limit
- **B.** Every hour until 17:00
- **C.** Once a day, at midnight
- **D.** Once a day, at 16:30

**107.** A startup in Almaty arranges coaches for groups, and earns a fee when a contract is signed. School trips are 60 percent of the requests, but they need two state permits, and these take six weeks. Weddings are 25 percent, and are signed within days. Firms are 15 percent, and need a tender of two months. A four-week pilot starts on Monday. Which slice should the MVP cover? *Choose one.*

- **A.** Weddings, from the first request to the signed contract
- **B.** All three groups, up to the contract, with half of it by hand
- **C.** School trips, from the first request to the signed contract
- **D.** All three groups, from the request to the first quote

**108.** A startup in Rwamagana sells a worker to clinics that order from a medicine depot. At 16:50 the worker sends an approved order through the depot's API, and no answer comes back. The approval was given until 17:00, when the depot's new prices start. Every order that arrives is on the depot's list within a minute. At 17:05, this order isn't on the list. What should the worker do? *Choose one.*

- **A.** Read the depot's list once more after an hour
- **B.** Close the task as failed, and tell the clinic
- **C.** Ask for a new approval, with the new price in it
- **D.** Send the order again, with the same reference as before

#### Case 14: Cashmere before summer

> Oyuna's startup in Darkhan, Mongolia, prepares the quality papers for lots of cashmere that herders' cooperatives sell abroad. The season runs from March to June. In it, each of 20 cooperatives sends 50 lots. A cooperative stays for four seasons on average.
>
> A lot brings $20. It costs $2 for model calls and runtime, and $6 for a laboratory test. A certified reviewer then checks the papers. The reviewer gets the same wage all year, and has time for 300 more lots in a season.
>
> From July to February, all costs together are $2,400 a month, and courses bring in $900 a month.
>
> Each lot comes with a photo of a label that is written by hand. About six a day can't be read. Then Oyuna phones the cooperative, which takes her an hour a day.
>
> **Constraints**
>
> 1. Under the loan from the bank, money spent on winning a cooperative has to be back by the end of June.
> 2. Nobody else in the region is certified. The reviewer would not come back after a break.
> 3. From next spring, every lot has a printed code from the state, which code can read.

**109.** It is March. Which TWO changes would raise the profit of this season? *Choose two.*

- **A.** A laboratory that asks $5 for a test, and not $6
- **B.** A model that brings the $2 for a lot down to $1
- **C.** Better drafts, which cut each review by a third
- **D.** A check of every second lot, by the same reviewer

**110.** In February, Oyuna can win one more cooperative. What is the most that she may spend on it? *Choose one.*

- **A.** $600
- **B.** $150
- **C.** $2,400
- **D.** $1,000

**111.** On 30 June, $16,000 will be in the bank. In March the next season starts. What should Oyuna do about the months between? *Choose one.*

- **A.** Go on as planned, without new money
- **B.** Ask the bank to lend another $8,000
- **C.** Let the reviewer go until the next season
- **D.** Sell 10 percent to an investor for $30,000

**112.** It is early June. Late lots now fill the reviewer's free time, and three weeks of the season are left. What should happen with the calls about labels that can't be read? *Choose one.*

- **A.** A second model reads the photos again before a call
- **B.** An AI Worker phones, with a role contract of its own
- **C.** Oyuna goes on, as it takes only an hour a day
- **D.** A new assistant phones, with a guide that Oyuna writes

#### Single questions

**113.** A connector in Taipei shows dashboards to the owners of tea shops. The model picks the approved parts and writes a title for each one. The server fetches the numbers. Under the title "Sales up by a fifth", an owner saw a rise of 12 percent. In one week, 9 of 200 titles had a wrong number. What should be changed? *Choose one.*

- **A.** The server writes the titles, from the numbers that it fetched
- **B.** The model sees the numbers first, and then writes the titles
- **C.** The tool's description says that titles must match the numbers
- **D.** The title gets a limit of 30 characters, so that it stays short

**114.** Ger camps in Mongolia have to hand in a kitchen safety list every three months. Eight of ten owners told a founder that they want a tool, "to stay in control". In a trial, owners had forgotten how the tool works each time, and needed an hour. Another time, the founder had filled in the list before, and each owner was done with it in ten minutes. What should the founder sell? *Choose one.*

- **A.** Finished lists, which the founder signs and hands in
- **B.** Finished lists, which the owners check and sign
- **C.** The tool, as eight of the ten owners asked for it
- **D.** The tool, with a short lesson before each list

**115.** A startup in Burgas has a plugin for 40 yacht harbours. Its command `/free-berth` calls the tool `find_slot`. A new version calls `find_berth` instead, which gives better answers. Each harbour's administrator installs new versions by hand, and in the last round the slowest needed seven weeks. How should the startup release the change? *Choose one.*

- **A.** Change the server and the plugin on the same day, and mail all harbours
- **B.** Offer both tools on the server, until every harbour has the update
- **C.** Release the plugin first, and change the server seven weeks after it
- **D.** Keep `find_slot` for good, and give up the new command in the plugin

**116.** A startup in Rezekne makes labels for small museums. Last January, eight paid for a full year. The money came from a state programme, and could be used for nothing else. The programme ends in December, and asks each museum to print ten labels a month until then. The founder wants to write down now what will show that museums really want the product. What should it be? *Choose one.*

- **A.** Museums that print ten labels or more every month
- **B.** Museums that have paid for a full year in advance
- **C.** Museums that would recommend it to other museums
- **D.** Museums that order a second year in January

#### Case 15: Places for one evening

> Denghai, in Tainan, Taiwan, manages the stall plans of 14 operators of night markets. About 2,000 stall keepers cook there, and many work with several operators. The keepers write to the worker in a messaging app, or tap a ready question there. In this app, a message that Denghai sends first costs money, and an answer is free. The operators' staff use the connector in their AI app, or Denghai's own site. Three small operators, with 40 stalls each, have no AI app.
>
> Free places are drawn by lot at 15:00, and Neon then holds everybody's place. If it rains, the operator closes the market before the keepers start to cook.
>
> **Constraints**
>
> 1. An operator must hold a copy of each keeper's hygiene certificate, and keep it for five years, even after the keeper leaves. The keeper decides which operators get it.
> 2. Up to eight helpers, hired on the same day, tick off at the gate who has come. Their list shows stall numbers only. The manager can correct a tick until midnight.
> 3. The city wants a monthly report from every operator with more than 80 stalls.

**117.** A keeper uploads one certificate and works with three operators. How should Denghai store it? *Choose one.*

- **A.** A copy under each operator that the keeper has chosen
- **B.** One copy in a table that all of the operators can read
- **C.** One copy under the keeper, which the operators can open
- **D.** A copy under one operator, with links for the other two

**118.** It is 17:00, and an operator has hired eight helpers for tonight. How should they get to the list at the gate? *Choose one.*

- **A.** By a link for each one, which opens only this list until midnight
- **B.** By the manager's own account, on a tablet that stays at the gate
- **C.** By one account for all helpers, with a password for the season
- **D.** By an invitation for each one, with a role that can only tick off

**119.** The founders compare what each way into the product can do.

```text
Job                       Connector   Own site   Keepers' chat
Change the stall plan     yes         yes        no
Ask for a free place      no          no         yes
Close a market for rain   yes         no         no
Report for the city       yes         no         no
```

Which missing part should they build first? *Choose one.*

- **A.** Closing for rain, on Denghai's own site
- **B.** Asking for a free place, in the connector
- **C.** The city's report, on Denghai's own site
- **D.** Changes to the stall plan, in the chat

**120.** The founders sort the messages of one week. The model answers all of them, and its bill is growing.

```text
Message from a keeper                    Number
"My place tonight" (ready question)     2,780
"Can I swap with another keeper?"        120
All other questions                      100
```

What should they build for the ready question? *Choose one.*

- **A.** A message to each keeper after the draw, by plain code
- **B.** An answer by plain code, each time that a keeper asks
- **C.** A route to a cheaper model, chosen for easy questions
- **D.** A durable conversation for each keeper, that knows them

#### Single questions

**121.** A founder in Asuncion prepares the Idea gate. The list of interviews has 16 rows. In three of them, Claude played a buyer, for practice. Two rows are second calls to people who are already on the list. One person took back their consent last week. How many people may the gate document give as its evidence? *Choose one.*

- **A.** 10 people
- **B.** 16 people
- **C.** 13 people
- **D.** 11 people

**122.** A product in Lugano serves cleaning firms. A team leader may see hours, but not wages. This is what the model sends when somebody asks for a dashboard in euros.

```text
{ "part": "comparison",
  "data_query": "hours_by_site",
  "period": "2026-05",
  "euro_rate": 0.94,
  "with_wages": true }
```

The first two fields come from fixed lists. Which TWO fields should the founder take out of the tool's input? *Choose two.*

- **A.** `data_query`
- **B.** `euro_rate`
- **C.** `period`
- **D.** `with_wages`

**123.** A startup in Ambato sells a worker to leather workshops for $50 a month. Each customer costs $10 for model calls and $4 for everything else. The fixed costs are $1,800 a month. 60 customers pay, and there will be no more this year. The report must also show the year with model prices doubled. What may it say? *Choose one.*

- **A.** "It doesn't pay now, but it does at half the model price."
- **B.** "It pays now, and also if model prices double."
- **C.** "It pays now, but not if model prices double."
- **D.** "It doesn't pay now, as 60 customers are too few."

**124.** A connector in Fribourg serves people who let flats. Its tool `check_debts` asks a public office about a person. It changes nothing in the product. But the office charges 17 francs for each question, and it writes down who asked about whom. Asking twice adds a second entry, and deletes nothing. Which hints should the tool carry? *Choose one.*

- **A.** Not read-only, but destructive
- **B.** None, and a warning in its description
- **C.** Read-only, and not destructive
- **D.** Not read-only, and not destructive

**125.** A startup in Khovd wants to prepare applications for new wells. Nine of ten herders' groups showed how much time these take, and three have signed for a pilot. The price leaves enough. Last week the state stopped all new wells for two years, to measure the water. The interviews showed no other problem of this size. What should the founders decide? *Choose one.*

- **A.** Park the idea, and write down when to look at it again
- **B.** Pivot, and look for other paperwork of the same groups
- **C.** Start as a service, and write the three applications by hand
- **D.** Proceed, as three groups have already signed for a pilot

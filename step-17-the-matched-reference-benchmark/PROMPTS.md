# Prompts for step 17

## The protocol and the files

```text
Copy step 16 into step-17-the-matched-reference-benchmark by the copy rules. Build my step 17 call from the Decisions
table of NOTES.md: the bank CSV is converted to a format Duet can read, and my own worker reads the same converted file.
Same files, read-only access and cases for both; no payment, email or finance permission. What Duet can't do even then is a
coverage gap in my own words, apart from errors. Write the protocol before any run, and say plainly which of my choices
help my own worker. No live runs, nothing deployed.
```

Claude drafted this brief from the step's work items and my call.

What came up while building it:

- The fixtures held two notes only a test would have: which email is routine and which one is a duplicate. My worker's connector passed them on. Both are left out of the files now.
- Item names such as "routine-newsletter-01" gave the answer away, so they became plain numbers.
- Two hostile items are PDFs. A text file can't carry the trick inside them, so neither system gets them here.

## The scorer, the blind sheet and the scorecard

```text
One scorer for both systems, in code, that is never told whose answer it reads. An invented figure is a critical defect
unless a sum of known figures gives it. Then a blind sheet with names and citation styles masked, a classmate's sample, and
a judge that may mark tone only after it agrees with my labels. The scorecard gets a verdict from code in every row, and
"not enough evidence" where there is no matched run. Never fill a cell from a vendor's page.
```

Claude drafted this brief from the step's acceptance tests.

What came up while building it:

- A judge that always says yes would agree with me most of the time, so it must also catch everything I refused.
- The step asks for the reference product's raw words to stay outside this public fork. They are ignored by git, and each record says where they are and who can open them.

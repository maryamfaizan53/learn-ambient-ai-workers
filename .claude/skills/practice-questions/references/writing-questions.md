# Writing new questions

Use this when the learner asks for more practice questions or a new mock. You write the whole set and its key **before** the learner sees any of it, save both, and run `validate` until it passes. The verdicts then come from the saved key, never from a judgement made after the learner answers.

## Where to save

- **More questions for a step:** `step-NN-<name>/work/extra/set-N/questions.md` and `answers.md` (the next free N).
- **A new mock:** `step-19-run-it-anywhere-then-decide/work/mock-c/` (then `mock-d/`, and so on), with `questions.md` and `answers.md`. Its sitting answers go in the same folder.

## What to write about

**Never ask the learner what to cover.** The scope is already set:

- **A step's set** covers only that step's topics: its **What you will learn** and **Key concepts**, and the lessons its **Learn first** section names, all on PCSF-F Domain 9, *Ambient Workers and Model Independence*. Take each right answer from what those say, and link the lesson in the answer's **Read:** link. Test the ideas the existing questions cover least, and never copy or lightly reword an existing question.
- **A Domain 9 mock** is 20 questions covering every Domain 9 objective, spread like Mock A and Mock B (their answers.md has the objective table).
- **A full mock** is the whole exam: 125 questions in the guide's domain counts (Domain 1: 7, Domain 2: 12, Domain 3: 7, Domain 4: 52, Domain 5: 8, Domain 6: 6, Domain 7: 9, Domain 8: 4, Domain 9: 20), in mixed order, no domain three times in a row except Domain 4, about ten choose-two. Domains 1 to 8 are the Academy's material: take their objectives' names from the PCSF-F exam guide in the learner's Academy fork (`docs/pcsf-f-exam-guide.md`), and link the Academy step each answer comes from, as the full mocks do.
- **The ask (number of questions):** 10 by default for a step, or what the learner asks for, up to 20 a set.

The objectives' names for Domain 9 are word for word as the bootcamp's own answers write them, for example *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers)*: copy them from an existing answer.

## The questions file

Open with these lines, then the questions:

```markdown
# Extra practice questions: step NN, set N        (or: # Generated Mock C)

> 🤖 Claude-written on <date> for extra practice. Its keys haven't been checked by an expert: if one looks wrong, check the lesson it names.
```

Each question:

```markdown
**N.** <a short scenario about an ambient worker at a moment of decision, then the question> *Choose one.*

- **A.** <option>
- **B.** <option>
- **C.** <option>
- **D.** <option>
```

Like the bootcamp's own questions, a few may show an exhibit (a small table: a run log, a list of approvals, a bill, a scorer's report), ask for a calculation (a cost per duty, a share of runs, a deadline), or ask for the right order (options such as `3, 1, 2, 4`). Each still has four options and *Choose one.* or *Choose two.*

### Questions that share a case

Exams in this style can also ask several questions on one longer case. Write about half of a set this way when it has eight questions or more, and the rest as single questions. Put the cases first:

```markdown
#### Case 1: <a short title>

> <the case: who it is about, what they have built, what is going on, in 80 to 210 words>
>
> **Constraints**
>
> 1. <a limit that holds for every question>
> 2. <another>

**1.** <this question's own facts, then what it asks> *Choose one.*

- **A.** ...

**2.** ...

#### Single questions

**5.** ...
```

- **The case must decide the answer.** For each question, name the one fact or constraint *in the case* that decides it, and the option that would be right if that fact were different. If no option would, the question doesn't need its case: rewrite it, or make it a single question.
- **Hide the case and read the question again.** If you can still pick the right answer with confidence, move the deciding fact out of the question and into the case.
- **Don't print the deciding fact twice.** The question doesn't repeat it, and neither does another question's text.
- **Three to five questions on a case,** each on a different decision, and never one whose answer gives away the next.
- **The answer names the fact:** "The case says the report is due within the hour (constraint 2), so ...".

## The answers file

```markdown
**N. B.** <why B is right, in one or two sentences>. <why each other option is wrong, naming it: (A) ..., (C) ..., (D) ...>. *PCSF-F Domain 9, Ambient Workers and Model Independence (9.3 Standing Duties and Once-Per-Event Triggers). Read:* [38.2 Standing duties as data](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/standing-duties-as-data/)
```

A choose-two answer is written `**N. A, D.**`. The **Read:** link goes to a book lesson linked in a step README (copied, never invented), or a step section.

## The style rules (the same as the bootcamp's own questions)

- **Scenarios from many kinds of businesses** (a clinic's scheduling worker, a distributor's order worker, a school's fees worker), as well as Ledger Desk, so the idea transfers.
- **Four options, one right** (two for *Choose two*), and every wrong option a mistake a builder could really make: an amount the model computed, a forwarded email taken as an approval, a model call before dedupe, a rule in a prompt instead of the record, a company taken from tool input, a key in a model input, a prohibited provider reached on failover, a stale approval honoured, a benchmark cell filled from a vendor's page, an "unavailable" scored as wrong. No joke options, and none that argue against themselves.
- **No giveaways.** The right answer is the longest option in no more than about a quarter of the questions, and not the shortest much more often. "Always", "never", "because", "since" or a two-part "X, and Y" shape must not mark the right or wrong options. Spread the right letters across A to D.
- **Plain English,** short sentences, for learners who may read English as a second language.
- **Never invent a URL.** Every book link is copied from a step README or a mock.
- **Never copy** a question from the steps, the four mocks, or the Academy's questions.

## Before the first question

Run `validate` on the folder (`--mock` for a mock). If it says NOT READY, fix every problem in the files and run it again. Then tell the learner: how many questions, that they are Claude-written with keys not checked by an expert, and that a key they doubt is worth checking against the lesson it names.

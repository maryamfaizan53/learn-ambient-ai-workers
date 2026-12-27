# Your class, week by week

> 📘 **Start of the semester? Set up first with the [Student Guide](../student-guide.md#start-here-at-the-start-of-the-semester).** It covers what you need, Step 00, how classes work, the milestones, grading and the rules. Come back here every week after that.

**This is the page you come back to every week of the semester.** Bookmark it. Everything for each class starts here.

Each class has a **workspace**: one page you work down in class, with the book lessons to read before it, the job, the new words, your design calls, what you'll make, a time plan for each meeting, each step's brief copied word for word, the boxes to tick before you leave, and the home work. The step READMEs stay the reference. The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home.

## Every week, the same rhythm

1. **Before class, read.** Each workspace starts with **Before class: read in the book**: the one lesson to read if you read only one, then the steps' other *Learn first* lessons. Class time goes on building, not on reading.
2. **In class, decide first, then build.** With every AI app closed, write the step's design call in the Decisions table of its `NOTES.md` (at least two options, your choice, why) and commit it. Then start a new session for the step, write your own prompts from the brief (keep them in `PROMPTS.md`), let Claude challenge your call, write the tests and eval cases first, and build. Most classes end with a peer check, in which a classmate tries to break your worker; some add a client role-play, an AI-free challenge or a defence rehearsal.
3. **Before you leave, check and commit.** Ask the work-checker skill, in each step's session, to check the step, then read the whole diff and commit and push in GitHub Desktop. Claude never commits for you.
4. **At home, follow "Home work after class N"** at the bottom of the workspace: finish the brief's work items and the run evidence, answer the practice questions on [their own pages](https://panaversity.github.io/learn-ambient-ai-workers/practice/) or with the practice-questions skill, write `NOTES.md` and your reflection, check each step before you commit it, tag it `step-NN-done`, and read for the next class. Plan about 8 to 13 hours a week; the heavy classes need more ([your home work budget](../semester-edition.md#your-home-work-budget), with what to cut first when you are short of time).

## The classes

| Class | Steps | Workspace | Submit after it |
| --- | --- | --- | --- |
| 1 | 00, 01 | [Class 1: Map the market and write the day](class-01.md) |   |
| 2 | 02, 03 | [Class 2: Two records and two providers](class-02.md) |   |
| 3 | 04 | [Class 3: Money, dates and the record](class-03.md) | Milestone 1 (to step 4) |
| 4 | 05 | [Class 4: Standing duties, in her words](class-04.md) |   |
| 5 | 06 | [Class 5: Triggers that fire once, and a worker that sleeps](class-05.md) |   |
| 6 | 07 | [Class 6: When to interrupt](class-06.md) |   |
| 7 | 08 | [Class 7: The inbox in the chat](class-07.md) |   |
| 8 | 09 | [Class 8: The day, end to end](class-08.md) | Milestone 2 (to step 9) |
| 9 | 10, 11 | [Class 9: Its own name, and approval bound to a revision](class-09.md) (two meetings) |   |
| 10 | 12 | [Class 10: The interruption test](class-10.md) |   |
| 11 | 13 | [Class 11: Its own browser](class-11.md) |   |
| 12 | 14 | [Class 12: Its own computer](class-12.md) |   |
| 13 | 15 | [Class 13: Keep the worker, change the model](class-13.md) | Milestone 3 (to step 15) |
| 14 | 16 | [Class 14: Many models and the league](class-14.md) |   |
| 15 | 17 | [Class 15: The matched benchmark](class-15.md) |   |
| 16 | 18 | [Class 16: Price the workload](class-16.md) |   |
| 17 | 19 | [Class 17: Run it anywhere, then decide](class-17.md) | Milestone 4 (to step 19), then the mocks |

The [semester timetable](../semester-edition.md#seventeen-classes) gives each step's work items in class and at home, and each class's total work.

## Your two skills

Both come with your fork: Claude Code finds them in `.claude/skills/`, Codex and OpenCode in `.agents/skills/`, and [`skills/`](../../skills/) holds their source and a zip for the Claude chat tab ([Step 00, instruction 2](../../step-00-readiness-check/README.md#build-it-with-claude)). Then you use them every week:

- **work-checker** checks a step before you commit it, in the step's session: `Use the work-checker skill to check my step 6 before I commit.` ([how it works](../work-checker.md))
- **practice-questions** asks you a class's or a step's practice questions one at a time, gives the verdict after you answer, and explains it: `Practice questions for class 5.` ([how it works](../practice-questions.md)). After class 17 it also runs the four mocks as timed sittings with no help until the end (or you sit them on their own pages or on paper).

## Submitting and grading

Each finished step is tagged `step-NN-done` in GitHub Desktop and pushed, and graded by the rubric in [SUBMITTING, section 9](../../SUBMITTING.md#9-how-each-step-is-graded), with its floors and its automatic-fail list. In a class you submit after each milestone, as the table above shows: update the form with your fork's URL, the last step you completed and your latest defence link ([section 8](../../SUBMITTING.md#8-submit-your-work)). The four project defences, recorded at home in one take, are pass or fail ([section 10](../../SUBMITTING.md#10-defend-your-project)). Write `Route: Semester edition` near the top of each step's `NOTES.md` ([the layout](../notes-template.md)).

## If you're stuck, behind or away

- **Stuck:** ask Claude in your step's session, then your study buddy, then your instructor ([If you get stuck or fall behind](../student-guide.md#if-you-get-stuck-or-fall-behind)).
- **Missed a class:** finish the missed step at home from its workspace before the next class, and tell your instructor. Write and commit its design call before you ask Claude about it ([If you miss a class](../semester-edition.md#if-you-miss-a-class)).
- **Go straight to your instructor, not Claude,** if a key may have been exposed, if a spending limit was hit and you don't know why, if real data reached a fixture or a commit, or if something touches grading or the exam rules.

**Every class, in one line:** read at home, then in class write your design call with every AI app closed and commit it, write your own prompts from the brief, tests and evals first, build with Claude, let a classmate try to break your worker, and commit and push before you leave. At home, follow the workspace's home work: finish the brief and the run evidence, answer the practice questions on your own before you see each answer, write `NOTES.md` and your reflection, check the step with the work-checker skill, then tag and push.

## The Student Guide

For anything that isn't about this week's class, see the [Student Guide](../student-guide.md): [how every class works](../student-guide.md#how-every-class-works), [practice questions](../student-guide.md#practice-questions), [the 17 classes in short](../student-guide.md#the-17-classes-at-a-glance), [grading and submission](../student-guide.md#grading-and-submission), [the rules](../student-guide.md#rules) and [what you need](../student-guide.md#what-you-need).

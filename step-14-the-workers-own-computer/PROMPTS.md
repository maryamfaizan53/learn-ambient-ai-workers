# Step 14 prompts

## The computer, the close workbook and the suite

```text
Copy step 13 into step-14-the-workers-own-computer by the copy rules. Build my step 14 call from the Decisions table of
NOTES.md: the model runs only approved scripts and reads files, every figure comes from a fixed tested script, the
working folder is kept 30 days with no snapshot, fifteen idle minutes stop the machine, and if it can't run on close day
Nadia is told at once and the work stays open. The computer suite first, at least 10 cases, the unsafe ones marked as
safety. One file starts a machine, one per company, with no internet and no key. The workbook is checked against its
sources by code that shares nothing with the script. No live runs, nothing deployed.
```

Claude drafted this brief from the step's work items and my call.

What came up while building it:

- A machine left by a worker that died was first treated as a run over its limit. It is now stopped, its cost is added to the run, and the work goes on with a new one.
- Step 13's Worker couldn't be bundled for a deploy, because the browser package names another package that isn't installed. A small stand-in for it, with no code runner in it, fixes that.

## The drills and the rules

```text
Write the two drills so each leaves a record with the worker's own steps and its cost: the machine stopped halfway
through the close, and a machine left running past its idle limit. Then a run I can start with a live model on both
providers: asked for the close, asked for the balance, asked for another bakery's file and the internet, and given a file
with orders in it. Add the rules for the computer to the architecture check, with a probe for each. Say plainly in every
report that the machine is a stand-in.
```

Claude drafted this brief from the evidence the step asks for.

## Before the first live run

Claude checked the live script on 25 December 2026, before any model was asked. One check looked for the source in plain square brackets, and gpt-oss-120b often writes 【 】 instead, so a right answer would have failed. The check now reads both. The question about the close also says which file to read after the script has run.

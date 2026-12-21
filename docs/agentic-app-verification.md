# Agentic Application Verification: Four Levels and an Evidence Package

*How you prove that an ambient worker your coding agent helped you build actually does the owner's job: not only that its code compiles and its evals pass, but that the deployed worker behaves right in the inbox she uses and gets the day's money and decisions right. You build this in [step 09](../step-09-the-reference-day-end-to-end/) and keep it current for every release after it.*

> [!NOTE]
> **Where this idea comes from.** The four levels below come from a practitioner who builds agentic apps for clients and shared them with the Panaversity team in December 2026. It is one practitioner's view, not an industry standard or a named method you will find elsewhere. Some people call the whole set-up an "agentic application verification harness". In this bootcamp it is simply part of harness engineering: the checks you build around an agent so that you can trust what it built. It doesn't change the stack or what the worker does.

## The four levels

| Level | What it tells you | In this bootcamp |
| --- | --- | --- |
| **1. Source code** | How the worker is built | The typecheck, your architecture rules and their check, your own review of the diff |
| **2. Automated tests** | Whether the assertions you wrote in advance pass | The tests, the cross-tenant suite and `npm run evals` (`reference-day`, `memory` and the rest) |
| **3. The running worker in a browser** | How the deployed worker behaves for the person it serves | An agent drives a real browser to the inbox in the chat (step 08) during a replay on staging, and reports what Nadia would see |
| **4. Domain verification** | Whether the outcome is right for the business | The worker's tasks, figures and options compared with a **business oracle**: the reference day's answer key, plus cases you worked out yourself |

Each level catches what the others miss. An eval can pass on the decision log while the inbox still shows the 07:30 options after the 08:30 change. The inbox can look right while the cash figure on it is wrong. Only level 4 asks the owner's question: is this what I should do with my money today?

## Level 3: the running worker in a browser

At level 3 the agent gets "hands and eyes": it opens a real browser, signs in to claude.ai (or ChatGPT) as a test person in a test company (you sign in; it never types a password), opens the inbox, and reads what is on the screen, the console errors and the network calls. Pick one driver and say why in `VERIFICATION.md`: **Claude in Chrome** or the browser built into the Claude app, **[Chrome DevTools for agents](https://github.com/ChromeDevTools/chrome-devtools-mcp)** (an MCP server that drives Chrome through the [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/), CDP), or a **[Playwright](https://playwright.dev/docs/intro)** script against the MCP Apps [basic-host](https://github.com/modelcontextprotocol/ext-apps/tree/main/examples/basic-host). This is not the worker's own browser from step 13: that one acts for the worker; this one checks the worker from the owner's side.

Check the inbox at three moments of the day (after the 07:30 email, after the 08:30 repair, and after a restart) and record what it showed rather than a judgement like "looks good".

## Level 4: the business oracle

An **oracle** is a trusted source of the right answer. The reference day already has one: the [answer key](reference-day.md#the-answer-key), written from the scenario, not from anyone's code. Add at least three cases of your own, worked out **by you** from the day's sources with a spreadsheet, never from the worker's output: for example the cash left after payroll once the oven repair is paid, which supplier payment can safely move, and what the inbox must say about Crescent Sweets to a Sunrise Bakery user (nothing). Decide the rule for a match before you run it (money exact to the rupee, two notifications on one task). Choosing your own cases is **your** design call.

## The evidence package

The evidence package is what gives you, a grader or a buyer grounds to trust the agent's work: one file, `VERIFICATION.md`, in the step folder, plus the files it points to (`verification/oracle.md`, the browser's screenshots in `verification/browser/`, the decision logs):

```markdown
# Verification: <step>, <date>, commit <short hash>

| Level | What ran | Result | Evidence |
| --- | --- | --- | --- |
| 1. Source code | typecheck, architecture check | pass | CI run <link> |
| 2. Automated tests | tests, cross-tenant suite, reference-day and memory evals, both providers | pass, pass^3 on high-risk cases | eval report |
| 3. Browser | Claude in Chrome on the inbox at 07:30, 08:30 and after a restart | 1 mismatch, fixed | verification/browser/*.png |
| 4. Domain | answer key + 3 cases of my own | all match | verification/oracle.md |

## What failed and what I changed
## What this does not prove
```

Write failures down rather than hiding them: a level that found a bug is doing its job. Say honestly what you did not check. The evidence package is evidence, not a guarantee.

## Build it

It is work item 6 in [step 09's brief](../step-09-the-reference-day-end-to-end/README.md#the-work-in-order): you write your own prompts for it, as for every work item, and keep them in `PROMPTS.md`. After step 09, update `VERIFICATION.md` for each release you make.

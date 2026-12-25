# The matched benchmark in plain words

State on 25 December 2026: the protocol, the files and the scorer are ready. **No matched run counts yet on either side**, so
nothing here says that my worker meets or beats Claude Duet or OpenAI Dots.

Claude Duet is unavailable to me for a fair run: it uses the memory of the Claude account it runs in, mine holds this project,
and my clean test account has no Pro plan. My December attempts were set aside, not scored: one had seen the answer key, the
others weren't run in Duet itself.

## What my worker does as well or better

**Not enough evidence.** Three runs of day a and of the five quiet days on both sides would settle rows 3 and 4 of the
[scorecard](scorecard.md). My worker's own tests pass on scripted answers; that is evidence about my code, not a comparison.

## What my worker does worse

These need no run, because my worker has nothing here and the vendor's page says the product does (documented, checked
13 December 2026):

1. **Ready-made connectors.** Duet lists Google Workspace, Slack, Notion and others. Mine has one sandbox connector and
   one supplier's portal.
2. **A phone app.** Duet has one on iOS and Android. Mine is read inside an AI app or an inbox.
3. **Her own browser.** Duet can use her Chrome where she is signed in. Mine can't, on purpose.

Voice is open: I have no vendor page that says it yet.

## Coverage gaps

None recorded: a product that wasn't run is unavailable, which isn't a gap and isn't a win for my worker. A gap appears here only after a real run, in the protocol's words, and apart from errors.

## What would change this page

`npm run matched -- --records` and `npm run score` after the runs. I then rewrite this page from the tables, including
every row where my worker falls short.

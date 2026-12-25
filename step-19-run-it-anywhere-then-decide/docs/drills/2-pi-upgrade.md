# Drill 2: a Pi upgrade on a copy

Drafted by Claude on 24 December 2026. **The rehearsal with the new release hasn't been run yet.** What is below the line "checked" ran with the installed Pi 1.8.0.

**The danger.** Pi keeps a conversation in its own format. A newer Pi changes the format when it opens the file, and there is no way back. A worker that is waiting for Nadia's yes would be in that file.

**Checked** (`test/drills/pi-upgrade.test.ts`):

| Question | Result |
| --- | --- |
| Does a run asleep on her approval take her yes when it is opened from a copy? | Yes, and the original file isn't touched |
| Does opening an older format change it at once? | Yes: from format 2 to format 3 |
| Can the installed Pi read a file a newer one has opened? | No: "newer than supported version". The whole file is refused |

The third one was made by raising the version number in the file by hand. It shows the refusal, not what a real new release changes.

## The rehearsal with a new release

npm listed 1.11.0 as the newest version on 24 December 2026. `agents` must be a version that supports it, so read its release notes first.

1. In this folder: `npm run drill:pi -- --write ../../pi-drill/waiting.sqlite` (make the folder `pi-drill` first).
2. Copy the whole step folder to a place **outside the repo**, without `node_modules`. Change only `@earendil-works/pi-durable`, `@earendil-works/pi-ai` and `agents` there, then `npm install`.
3. In the copy: `npm run typecheck`, `npm test`, `npm run test:restart`.
4. In the copy: `npm run drill:pi -- --read <the file from step 1>`. It opens a copy of the file and gives the answer. Good: `answer: 'approve'`. Write down `before` and `after`.
5. Back in this folder: `npm run drill:pi -- --read <the copy that step 4 made>`. This is what a rollback would meet.

| | Result |
| --- | --- |
| Versions | |
| Typecheck and tests in the copy | |
| Format before and after | |
| Her yes after the upgrade | |
| The old Pi on the upgraded file | |
| Date | |

## If the upgrade goes wrong in use: fix forward

1. Switch the worker off for each shop (`npm run worker:switch`). What arrives waits; nothing is lost.
2. Don't roll the deploy back. The old Pi can't open what the new one has touched.
3. Tasks, drafts, approvals and the record are in Postgres, not in Pi's file. Find what is waiting from there.
4. Repair in a new version, with a test that fails first, and deploy that.
5. If a conversation can't be opened, start a new one from the task's record. An approval that was waiting is asked for again.
6. Switch on for the sandbox shop, look at one morning, then the others.

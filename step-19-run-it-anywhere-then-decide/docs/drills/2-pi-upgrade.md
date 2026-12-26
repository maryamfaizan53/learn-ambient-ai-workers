# Drill 2: a Pi upgrade on a copy

Drafted by Claude on 24 December 2026. **Claude ran the rehearsal with Pi 1.11.0 on 26 December 2026**, on a copy outside the repo; the results are in the table below. What is under "Checked" ran with the installed Pi 1.8.0. Nothing was upgraded in this folder.

**The danger.** Pi keeps a conversation in its own format. A newer Pi changes the format when it opens the file, and there is no way back. A worker that is waiting for Nadia's yes would be in that file.

**Checked** (`test/drills/pi-upgrade.test.ts`):

| Question | Result |
| --- | --- |
| Does a run asleep on her approval take her yes when it is opened from a copy? | Yes, and the original file isn't touched |
| Does opening an older format change it at once? | Yes: from format 2 to format 3 |
| Can the installed Pi read a file a newer one has opened? | No: "newer than supported version". The whole file is refused |

The third one was made by raising the version number in the file by hand. It shows the refusal, not what a real new release changes.

## The rehearsal with a new release

`agents` must be a version that supports the new Pi. On 26 December 2026 npm lists Pi 1.12.0, but the newest `agents` (0.38.1) asks for Pi `~1.11.0`. So the pair to rehearse is **Pi 1.11.0 with `agents` 0.38.1**, not the newest Pi.

1. In this folder: `npm run drill:pi -- --write ../../pi-drill/waiting.sqlite` (make the folder `pi-drill` first).
2. Copy the whole step folder to a place **outside the repo**, without `node_modules`. Change only `@earendil-works/pi-durable`, `@earendil-works/pi-ai`, `@earendil-works/pi-schema` and `agents` there, then `npm install`.
3. In the copy: `npm run typecheck`, `npm test`, `npm run test:restart`.
4. In the copy: `npm run drill:pi -- --read <the file from step 1>`. It opens a copy of the file and gives the answer. Good: `answer: 'approve'`. Write down `before` and `after`.
5. The rollback. In the copy: `npm run drill:pi -- --write ../new-waiting.sqlite`. Back in this folder: `npm run drill:pi -- --read <that file>`. This is the old Pi with a conversation the new Pi left waiting. (Don't use the file from step 4: its answer is already given, so it only says `the answer was closed`.)

| | Result |
| --- | --- |
| Versions | Pi 1.8.0 to 1.11.0, `agents` 0.35 to 0.38.1 |
| Typecheck and tests in the copy | Typecheck clean. Restart test 1 of 1. The whole suite: 1,281 passed, 24 skipped, 4 failed. None of the four is about Pi: three are the known `test/plugin` failures (no `plugin` folder beside the step), and one checks that the step folder sits in a `step-NN` repo path, which the copy does not |
| Format before and after | 3 and 3: this release doesn't change it |
| Her yes after the upgrade | Taken: `answer: 'approve'` |
| The old Pi on the upgraded file | Opens it, and takes the yes. So a rollback from 1.11.0 to 1.8.0 worked for a waiting approval. Only this case was tried |
| Date | 26 December 2026, run by Claude |

## If the upgrade goes wrong in use: fix forward

1. Switch the worker off for each shop (`npm run worker:switch`). What arrives waits; nothing is lost.
2. Don't roll the deploy back. The old Pi can't open what the new one has touched.
3. Tasks, drafts, approvals and the record are in Postgres, not in Pi's file. Find what is waiting from there.
4. Repair in a new version, with a test that fails first, and deploy that.
5. If a conversation can't be opened, start a new one from the task's record. An approval that was waiting is asked for again.
6. Switch on for the sandbox shop, look at one morning, then the others.

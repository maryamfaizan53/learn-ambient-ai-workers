# Sessions with a classmate playing Nadia

Evidence: **a person's session**, on a local copy of the database with synthetic data. The clock is the script's own. The raw answers are in `evals/recorded/duties-session-*.json`.

| Session | Minutes for the four duties | Messages | Activated | Proposals |
| --- | --- | --- | --- | --- |
| 24 December 2026, 03:45 Pakistan time | 2.4 | 4 | none | none shown |
| 24 December 2026, 03:59 Pakistan time | 1.2 | 6 | morning brief, watch my bills | two shown, none accepted or declined |
| 24 December 2026, 04:04 Pakistan time | 0.4 | 6 | morning brief, watch my bills | two recorded as accepted; one of them wrongly, see below |
| 25 December 2026, 15:55 Pakistan time | not asked again | 3 | set up from the third session | Metro Flour accepted, Gulf Pack declined |

**The first session activated nothing.** Every answer began with "Haan" and went on with conditions ("Sirf urgent maslay par alert dena", "sirf critical emergency mein notify karna"). The worker applies a duty only on a plain yes to exactly what it read back, so it applied none of the four. With no active duty that reads the documents, discovery had nothing to propose, so the accept and decline part didn't happen.

**The rule stays.** One answer asked for something the read-back didn't say: "critical emergency" at night, where the duty said "urgent". Taking that as a yes would have started a duty she hadn't described, and dropped her condition without a word.

**What was wrong was the reply she got.** "That isn't a yes; nothing changed" didn't say what to do next, and the session moved on. The worker now says why nothing changed and how to accept or change it, and the session lets her answer again (three times at most). Every answer is recorded and counted.

**The second session activated both duties** in 1.2 minutes, on a plain "han" to each. The two other duties stay drafts until step 11, as decided. Both proposals were shown and neither counted:

- Metro Flour: "Haan, yeh tajweez manzoor hai... payment se pehle meri approval zaroor lena." A yes with a condition, so nothing was applied. The condition was already in the read-back, but the worker can't be sure of that, so it asks for a plain yes.
- Gulf Pack: "Nahi, is tajweez ko abhi approve mat karo. Pehle... details dikhao." A clear no, answered with how to accept. That was a fault.

**What changed after it.** A clear no now declines a proposal even with more words, because refusing changes nothing; the words are kept in the record. A no that also sounds like a yes ("nahi nahi, theek hai kar do") counts as neither. Each reply is now answered for what it was, and a proposal can be answered again, three times at most.

These two answers were not counted afterwards: the record stands as it ran.

**The third session holds a wrong entry.** It recorded "han" to both proposals, so both were accepted. The founder says that her classmate gave the answers and decided to accept Metro Flour and decline Gulf Pack, which agrees with the "Nahi" to Gulf Pack in the second session. That is the founder's statement, not something the file shows. The file is unchanged, and its acceptance of Gulf Pack is not counted as her decision. It ran in 0.4 minutes for four duties, so its times say little about reading them.

**The fourth session asked only the two proposals** (`duties-session-2026-12-25T1055.json`), with the duties set up from the third session.

- Metro Flour: accepted. Her first answer was a yes with conditions, so nothing changed and she was told how to accept. Her second was a plain "haan", and the duty became active. The two answers took 82 and 69 seconds.
- Gulf Pack: declined, in 128 seconds. The worker won't suggest it again before 3 June 2027.

**The decline is her decision, not her own sentence.** Her first wording was "Abhi nahi. Gulf Pack ke bills aur payroll records verify karne ke baad hi approve karungi." It was not sent, because the worker was expected to read it as neither a yes nor a no. Claude suggested the sentence she then typed, which is the one in the file. The first wording is not in the file; it is written here as reported. So this session shows that a clear no is recorded and kept, and does not show that the worker understands a no in the words a person first chooses.

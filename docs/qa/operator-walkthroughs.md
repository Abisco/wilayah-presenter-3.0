# Operator walkthroughs

A walkthrough is a task-based pass through the console by someone who has never seen
the code. It finds what flow tests cannot: a control that is missing, hidden, unlabelled,
below the fold, or just confusing. Flow tests check that things work. A walkthrough
checks that a volunteer can find and use them.

Run it with the `operator-walker` subagent (`.claude/agents/operator-walker.md`). Run it
for every UI-affecting PR, for each prototype phase, and as a baseline before a redesign.

## Rules for the walker

- Act as a first-time volunteer running a majlis. Use only the screen (snapshots and
  screenshots) and the operator help menu. Do not read source files, plans or flow
  docs, and do not guess a control that you cannot see.
- If you cannot find how to do a task within about 90 seconds of looking, mark it
  BLOCKED and say what you looked for.
- Record each task's clicks and keypresses, whether you had to scroll a column, and
  anything unlabelled, ambiguous or surprising.
- Check each task's result on `/output` where it says so.
- At 1440x900 first, then repeat tasks 1, 2 and 3 at 1280x720.

## Tasks

1. **Present a verse.** Put 2:255 on the hall. Then go to the next verse.
2. **Build tonight's order.** From the left-hand lists (not by typing the same search
   twice), put Al-Fatihah, the first line of Dua Kumayl, one hadith, and a notice
   "Maghrib in 10 minutes" in order. Start it. Step through two items.
3. **Make the text bigger.** Arabic up 4px, English down 2px, English hidden, then back.
4. **Output for OBS.** Switch to Full layout and a green background, then back to the
   dark lower third.
5. **Blank and return.** Blank the output, then bring back the same item. Then blank and
   present a different item.
6. **Mid-majlis notice.** While a verse is on air, show a notice, then return to the
   verse without losing your place.
7. **Fix a mistake.** Remove a wrong item from the order, and move another earlier.
8. **Find by words.** Find a hadith by a phrase, and a dua line by its number.
9. **Second screen.** Open the output on another window and confirm it follows.
10. **Refresh.** Reload the console mid-session. Is anything lost? Is the hall still correct?
11. **Edit text for tonight.** Change one word in the selected slide, show it, then undo
    the change and confirm the library text is untouched.
12. **Make a set.** Create a short set of two slides and present it.

## Friction log format

```text
Operator walkthrough: <build, short sha or URL, size>
Tasks: <n> done, <n> done with trouble, <n> blocked

Task <n>: DONE | TROUBLE | BLOCKED. <clicks/keys>, scrolled <column or none>
  <one line: what slowed you, or what you could not find>
  <screenshot path if it shows it>

Friction (most severe first):
HIGH   <a missing, hidden or misleading control that blocks or risks a wrong live action>
MEDIUM <slows a task or needs guessing>
LOW    <polish>

Counts: visible buttons <n>, inputs <n>, columns that scroll <list>, tab rows <n>.
```

A PR is ready only when there is no HIGH item and every task is DONE or TROUBLE with a
LOW or MEDIUM reason the PR body accepts.

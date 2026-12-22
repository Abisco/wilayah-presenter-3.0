# Flow: Quick Present

**Who:** an experienced volunteer used to Wilayah Presenter v2, who types a
reference, presses Enter, and drives with the keyboard.

**Why it matters:** v2 speed is the parity bar. If quick presenting takes more
keystrokes than v2, volunteers will not switch. This flow is also the baseline
for the console redesign (#226): every later slice must keep it passing, or
change the doc and the script together.

## Setup

From the repository root, on Linux or macOS with Node 22 and agent-browser
(`npm i -g agent-browser && agent-browser install`):

```bash
corepack enable && pnpm install --frozen-lockfile
pnpm qa:server start --port 5173
```

Use another `--port` everywhere if 5173 is taken.

## Run

```bash
pnpm qa:flow quick-present --port 5173 --session qa-quick-present
```

It prints `PASS`, `FAIL` or `SKIP` for each step below, with the reason under a
failure, and exits 1 if any step failed. Screenshots and `report.json` go to
`tmp/qa/quick-present/`. A failed step also saves `NN-failed.png`. Every step
after the first depends on the one before it, so a failure skips the rest.

## Steps

1. Console opens and Present opens /output in a second window
2. Typing 2:255 in search and pressing Enter puts Al-Baqarah 2:255 on /output in Arabic and English
3. Arabic only shows the Arabic and hides the English translation
4. English only shows the translation and hides the Arabic
5. Both shows Arabic and English again
6. Shift+Q hides the Arabic and leaves the English
7. Shift+Q again brings the Arabic back
8. Shift+E hides the English and leaves the Arabic
9. Shift+E again brings the English back
10. Next moves the output one verse on, to 2:256
11. Previous moves the output back to 2:255
12. Previous again moves the output to 2:254
13. The right arrow key steps the output forward to 2:255
14. Clicking the 2:256 preview tile only selects it: Present turns pending and /output stays on 2:255
15. Present puts the selected 2:256 on /output and the console shows it on air
16. Selecting 2:255 again leaves /output on 2:256
17. Previous with 2:256 on air carries the output to 2:254, past the unpresented 2:255
18. Clicking the 2:255 tile and pressing Enter puts it on /output, with no blur in between
19. Enter after clicking Next or Previous leaves the output where the step put it and never steps again
20. Next with 2:255 on air carries the output to 2:256
21. Selecting 2:255 leaves /output on 2:256
22. Space on a focused Previous steps again each time and never just presents the selection
23. Next with 2:253 on air carries the output back to 2:254
24. Selecting 2:255 leaves /output on 2:254
25. A Prepared text edit on a slide that is off air stays out of the hall until Present, then shows
26. Adding 2:255, 2:260 and 2:262 to the Queue leaves /output, the selection and the Library arrows alone
27. Start with 2:256 on air puts the first Queue row, 2:255, on /output and the arrows follow the Queue
28. Next follows the Queue to 2:260, not the Library verse 2:256
29. Picking 2:253 from search only selects it, and the arrows go back to the Library
30. Next carries the output along the Library to 2:254
31. Clicking Queue row 2 only selects it, and Next then follows the Queue to row 3, 2:262
32. Removing the on-air row keeps 2:262 on /output and moves only the selection to 2:260
33. Removing every row disables Start with its reason, hands the arrows to the Library and leaves /output alone
34. Start from the keyboard leaves focus on Present, and Enter afterwards never restarts the Queue
35. Next names the next row even when it holds the same verse, and keeps focus at the end of the Queue
36. The Queue and Library tags sit fully inside Next and Previous, beside the reference, at 4.5:1 contrast, at 1440, 1280, 1024 and 390
37. Emptying a running Queue anchors the arrows at the on-air slide, so Next goes on from it, not from the older Library pick
38. Start stays in view next to the hall at 1024x768 and 390x844, and a real click on it starts the Queue

Every step acts on the console tab and then asserts what the `/output` tab
shows: the live title, and whether the Arabic verse and the English translation
are on screen. The output is checked at 1920x1080, the console is driven at
1440x900. Arabic counts as shown when the Arabic verse number, such as `(٢٥٥)`,
is on screen, and as hidden when no Arabic script is. English counts as shown
when the reference marker, such as `(2:255)`, is on screen. The verse body is
pinned too, so the right title over the wrong text fails: the script holds the
opening words of 2:254, 2:255 and 2:256 in each language (compared without Arabic
diacritics, which differ between text variants) and expects them present or
absent with the language. A step also fails if the output shows "loading" or
"no live content".

Step 2 types in the search box and presses Enter with no result clicked and the
the mouse moved to the top-left corner, away from the results. Steps 3 to 5 click the output language
radios through their labels. Steps 6 to 9 press the hotkeys after dropping
focus, since hotkeys ignore form fields and the language radios of steps 3 to 5 keep focus. Steps 10 to 12
click the **Next** and **Previous** cards (labels start `Next:` and
`Previous:`). Step 13 presses the right arrow.

Steps 14 to 25 cover select versus present (#230). Clicking a preview tile
changes only the selection, so the console's **Selected** card and **Present**
button turn pending (`data-selection-state` and `data-present-state` read
`pending`) and the console preview, labelled `Selected slide: <title>`, follows
the selection while `/output` stays put. Present or Enter puts the selection on
air and both attributes read `on-air`. With something on air, Next and Previous
carry the output with the selection. Steps 18 and 19 never drop focus: a click
on a card keeps focus in Chrome, so the app moves focus to the **Present** button
after any select-only click, and the step asserts that before it presses Enter.
Without that, Enter would click the tile again, or step again after Next or
Previous. Step 19 waits 600 ms after Enter and checks the output did not move.
With the selection on air, Enter there is a no-op, so step 19 only proves nothing stepped.
Focus moves only after a pointer click: step 22 activates **Previous** from the keyboard
with 2:255 selected and 2:256 on air, and checks focus stays on it. The first Space
carries the output to 2:254, and the second steps again to 2:253 (it has no pinned text,
so only the title is checked). A press that moved focus to **Present** would have turned
the second Space into a present of 2:254. Next and Previous carry the output whenever
anything is on air, so nothing is ever left pending by them here; the case with nothing on
air, where they only preview, cannot be reached from the console and is covered by
`presenter-session-actions.test.ts`. Step 25 types into the Prepared text editor while
2:255 is selected but off air. The panel says the hall sees the edit when it is presented,
so the step asserts the hall does not show it yet, presses Present, and asserts `/output`
then shows the edited text.
The header button that opens the output
window is labelled **Output** (its title is `Open the live output window`).

Steps 26 to 38 cover the Queue and which list the arrows follow (#234). There is no
Browse or Playlist switch: the last thing picked decides. The Queue panel says so
(`[data-arrows-follow]` reads `library` or `queue`), marks the row the arrows continue
from (`data-queue-row-following`), and the **Next** card names the slide the arrow goes
to. The Queue holds 2:255, 2:260 and 2:262, added from the search results' **Add** button
(`scripts/qa/queue-console.ts`), in an order that differs from the Library, so an arrow
that follows the wrong list lands on the wrong verse. Step 27 presses **Next** first, so
**Start** has to change what is on air, and checks focus lands on **Present** after the
pointer click, since Enter on a focused Start would restart the Queue. Step 29 picks a
search result with its preview button, which only selects. Steps 31 to 33 click a row's
select button, then remove rows: removing the on-air row keeps its verse on `/output` and
moves only the selection, and an emptied Queue leaves Start disabled with its reason
visible and the arrows on the Library. Every "stays on" check waits 500 ms and then
reads, so a late change is caught. Step 34 adds 2:255 twice and 2:260, presses Enter on a focused **Start**, and checks focus is on
**Present** (not Start), so the next Enter presents and cannot restart the Queue; with row 2
selected Start is disabled and says the Queue is already running. Step 35 relies on the same
queue: from row 2 (a second 2:255) the **Next** card must still name row 3, 2:260; at the last
row, Space on the focused **Next** goes nowhere and focus stays on it (the button is
`aria-disabled`, not `disabled`, so keyboard focus is not dropped). The **Next** and
**Previous** buttons carry a Library or Queue tag (`data-arrows-follow`), which steps 27 and
29 assert. The unit tests in `presenter-arrows-follow.test.ts` cover
the transitions this flow cannot reach, such as Start while blanked.

Step 36 reads the tag on both buttons (`data-step-tag`) while the arrows follow the Library and then the Queue, at four widths: the tag must say the right list, lie inside the button and inside the label area (so it cannot overhang or be cut), the reference (`data-step-reference`, as in 2:255) must stay visible, and the tag's text must reach 4.5:1 against its own fill. Step 37 starts a two-row Queue, presses **Next** to 2:260, removes both rows and checks the selection moved to the on-air 2:260 and that **Next** then reaches 2:261 (counting from the older Library pick, 2:253, it would have been 2:254). Step 38 checks the compact Start bar under the stage (`data-queue-start-bar`, shown below 1280px where the Queue is far below the hall) is inside the visible window without scrolling, and that a real click on it starts the Queue and leaves focus on **Present**.

## What good looks like

Each action changes the output at once, the language toggles never leave the
output empty, and Previous and Next move by one verse. Open the screenshots and
check what the script cannot:

- `02-output.png`: Al-Baqarah 2:255 with Arabic above English, nothing cut at
  any edge.
- `03-output.png` and `04-output.png`: one language on screen, laid out as
  deliberately as the two-language view, not stranded in a corner.
- `10-output.png` and `12-output.png`: 2:256 and 2:254.
- `14-console-pending.png`: the saffron **Selected** card, the green **Present**
  button, and a preview that did not move while the selection changed.
- `15-console-on-air.png`: the same layout with Present muted and **Selected**
  saying it is on air.
- `26-console-queue.png` and `27-console-started.png`: the Queue in the right
  column with its rows, **Start** enabled, row 1 marked on air after Start, and
  "Arrows follow: Queue".
- `33-console-queue-empty.png`: the empty Queue, Start greyed out with the
  sentence that says why.

## Enter with a hovered search result (#185)

Today, Enter presents the search result the mouse is over, not the one the
keyboard highlighted. This is a recorded bug, not a requirement, and the flow
does not assert it. The script moves the mouse to the top-left corner before step 2
types, so the hovered row cannot take Enter.

To see it, observed 2026-12-21 on `main`, with agent-browser (the console is
the active tab and the output window is already open):

```bash
S="--session qa-quick-present"
agent-browser $S mouse move 290 502                           # over where the third row will appear
agent-browser $S fill '[aria-label="Quran search"] input' Kawthar
agent-browser $S press Enter                                  # presents Al-Kawthar 108:3
```

Without the mouse move, Enter presents Al-Kawthar 108:1, the first result,
which is the keyboard-highlighted row. With the mouse over the third row, the
highlight jumps to 108:3 and Enter presents that. The cause is the result row's
`onMouseEnter`, which sets the same focused index that the arrow keys and Enter
use (`presenter-app.tsx`, search results list). A row that appears under a
resting pointer triggers it.

When #185 is fixed, add a step to this script that parks the mouse over a row
and asserts Enter presents the highlighted one, and delete the paragraph above.

## Evidence

Attach `02-output.png`, `10-output.png` and `27-console-started.png` to the PR, plus the printed PASS/FAIL
lines.

## Known quirks

- agent-browser has one viewport per session, not per tab. The script resizes
  when it switches tabs, so do the same when driving by hand.
- Present opens `/output` as a second tab. Background tabs are throttled and
  stop syncing; the script runs `agent-browser tab keep live <tab>` to prevent
  that. Refs go stale after switching tabs, so snapshot again.
- Shift+Q and Shift+E toggle one language off and never leave both off: hiding
  the Arabic when English is already hidden turns the English back on. The
  script only checks the one-step toggles.
- Arabic waqf marks render as boxes unless Noto Naskh Arabic is installed
  (`~/.fonts` on Linux).
- Step 1 can fail with `Present opened no /output tab` right after a cold
  start, with the second tab listed with an empty URL. Rerun once before
  reporting an app bug.
- Errors such as `CDP connection closed`, `no response came back`, or a
  first-step `Wait timed out` mean the browser died or agent-browser lost a
  reply, usually from memory pressure. Rerun once before reporting an app bug.

## Teardown

```bash
pnpm qa:server stop --port 5173
```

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
14. Clicking the 2:256 Library row only selects it: Present turns pending and /output stays on 2:255
15. Present puts the selected 2:256 on /output and the console shows it on air
16. Selecting 2:255 again leaves /output on 2:256
17. Previous with 2:256 on air carries the output to 2:254, past the unpresented 2:255
18. Clicking the 2:255 Library row and pressing Enter puts it on /output, with no blur in between
19. Enter after clicking Next or Previous leaves the output where the step put it and never steps again
20. Next with 2:255 on air carries the output to 2:256
21. Selecting 2:255 leaves /output on 2:256
22. Space on a focused Previous steps again each time and never just presents the selection
23. Next with 2:253 on air carries the output back to 2:254
24. Selecting 2:255 leaves /output on 2:254
25. A Prepared text edit on a slide that is off air stays out of the hall until Present, then shows
26. The Library lists every verse of the surah, keeps the selected verse in view and marks the one on air
27. Typing in the search box replaces the verse list with the results, and clearing it brings the list back
28. Clicking a search result only selects it and leaves the hall where it was
29. Enter presents the keyboard-highlighted result, never the one under the mouse (#185)
30. Enter straight after typing a longer reference presents that reference, not the results of the shorter one
31. A bare digit outside any field starts a Quran reference search, and Enter presents it
32. Enter while the results are for an earlier word presents nothing, then presents the first result once they land
33. A result's own Present button puts it on air and clears the search, like Enter
34. Arrow keys keep their row after the results of the Hadith tab settle
35. Clicking a deep Library row straight after the list jumps there selects that row, five times in a row
36. Present after clicking a search result clears the search, like Enter in the box
37. With the Quran data blocked the Library says so with a Retry, the preview says the slide cannot load, Present is unavailable with its reason, and Retry brings the list back
38. Adding 2:255, 2:260 and 2:262 to the Queue leaves /output, the selection and the Library arrows alone
39. Start with 2:256 on air puts the first Queue row, 2:255, on /output and the arrows follow the Queue
40. Next follows the Queue to 2:260, not the Library verse 2:256
41. Picking 2:253 from search only selects it, and the arrows go back to the Library
42. Next carries the output along the Library to 2:254
43. Clicking Queue row 2 only selects it, and Next then follows the Queue to row 3, 2:262
44. Removing the on-air row keeps 2:262 on /output and moves only the selection to 2:260
45. Removing every row disables Start with its reason, hands the arrows to the Library and leaves /output alone
46. Start from the keyboard leaves focus on Present, and Enter afterwards never restarts the Queue
47. Next names the next row even when it holds the same verse, keeps focus at the end of the Queue and stays readable under the pointer
48. The Queue and Library tags sit fully inside Next and Previous, beside the reference, at 4.5:1 contrast, at 1440, 1280, 1024 and 390
49. Emptying a running Queue anchors the arrows at the on-air slide, so Next goes on from it, not from the older Library pick
50. Start stays in view next to the hall at 1024x768 and 390x844, and a real click on it starts the Queue
51. Shift+Enter in the search keeps the newest Queue row in view at 1440x900, scrolling only the Queue column
52. Alt+digit switches Library tabs from inside the search box without typing a symbol, and a bare digit is not a tab key
53. Switching tabs with the keys or the mouse leaves the selection, what is on air, /output and the stage alone
54. The Hadith tab pages both ways with its end shown, a click only selects, Next names the next hadith, and Present then Next carry the output
55. A hadith opened from search still has neighbours: Next and Previous name the hadith either side, never End
56. Hadith search lists only hadith, and a Quran or Duas search never lists one
57. A Quran reference typed in Hadith, Duas or Notices shows a one-line hint, and Search Quran opens the Quran tab with the same text
58. The tab strip wraps onto a second row when its tabs do not fit, shows every tab fully at one height and never scrolls sideways, at 390x844 with no page scroll
59. Alt+digit is left alone in the prepared text editor and behind the help popover, where Option+digit still types and nothing switches tab
60. Enter on a Hadith paging button keeps focus there, and a second Enter puts nothing on air
61. A reload keeps the active Library tab, opens the tab that owns the selection when none is remembered, and ignores an unknown stored tab
62. The Duas tab lists Ziyarat Ashura with its text, a click only selects, Enter presents the line with its citation and Next carries one line
63. A dua line opened from search keeps its neighbours, Duas search lists only ziyarat and duas, and a Kumayl search says what the console holds
64. Alt+3 and Alt+4 open Duas and Notices from the search box, and in the notice editor Option+4 still types and no tab changes
65. In the Notices tab, Add to Queue only queues and Present now alone puts the notice on air, with nothing moving under the pointer
66. The notice draft survives tab switches and Text or Timer, a Quick start over typed text asks first, and only Clear empties it
67. A timer written in the Notices tab starts at Present now, not at Add to Queue, and the output shows its label and a clock
68. The Notices and Duas lists sit inside the Library at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844, typing in the editor never moves the stage, and Present now is reachable and a real click on it moves nothing
69. Escape on the Replace or Keep prompt keeps the draft and returns focus to the chip, and a following Enter puts nothing on air
70. Enter in the Title, timer label or minutes field presents nothing and queues nothing; only the Present now button does
71. An unsent notice draft survives a reload with a Restored note and puts nothing on air, and Clear removes it for good, and Present now or Add to Queue keep it marked as sent
72. A salaat countdown whose prayer time has passed refuses Present now with the reason beside the button, and nothing new goes on air
73. An Ashura instruction line shows an Instruction tag in the Duas list, previews without going live, and presents its English text on /output
74. Recitations opens with Alt+5 and lists the set with its text, a click only selects, the chorus and verse slides draw the same lines in the row, the preview and /output, Present then Next carry /output, and no Tools panel is left
75. A set the output cannot load shows its note, keeps Present and Enter off, keeps the search when Enter only selects it, and leaves /output alone (#182)
76. New set opens over the list from the Recitations tab header with focus inside, Esc returns focus to the button, a draft survives closing, and a tab key leaves the editor
77. Edit opens the set in the builder with its text and title loaded, and Esc returns focus to Edit
78. With a verse on air and a set the output cannot load previewed, the right arrow and Next move the selection only, and the hall stays on the verse (#182)
79. Edit on a set only this browser holds says so, names Save as a copy to the cloud, and refuses it with the reason cloud saves give
80. An unedited set presents from its editor, and the same set edited but not saved is refused with a reason and leaves the hall alone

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

Step 2 types `2:255` in the Library search box and presses Enter with no result
clicked. Steps 3 to 5 click the output language
radios through their labels. Steps 6 to 9 press the hotkeys after dropping
focus, since hotkeys ignore form fields and the language radios of steps 3 to 5 keep focus. Steps 10 to 12
click the **Next** and **Previous** cards (labels start `Next:` and
`Previous:`). Step 13 presses the right arrow.

Steps 14 to 25 cover select versus present (#230). Clicking a Library row (the
verse list on the left, rows labelled `Show <title>.`) changes only the selection, so the console's **Selected** card and **Present**
button turn pending (`data-selection-state` and `data-present-state` read
`pending`) and the console preview, labelled `Selected slide: <title>`, follows
the selection while `/output` stays put. Present or Enter puts the selection on
air and both attributes read `on-air`. With something on air, Next and Previous
carry the output with the selection. Steps 18 and 19 never drop focus: a click
on a card keeps focus in Chrome, so the app moves focus to the **Present** button
after any select-only click, and the step asserts that before it presses Enter.
Without that, Enter would click the row again, or step again after Next or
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
Steps 26 to 37 cover the Library (#231). Step 26 counts the rows of Al-Baqarah:
286 verses plus the Bismillah the arrows step through, no missing-verses alert, the
selected row fully inside the scrolling list, and the green on-air dot on 2:255.
Step 27 types `Kawthar` and checks the results take the verse list's place, then
checks the clear button brings the list back. Step 28 clicks the 108:1 result and
checks the selection is pending while `/output` stays on 2:255. Step 29 parks the
mouse over the third result, presses ArrowDown once and Enter, and expects 108:2, the
keyboard-highlighted row: neither the hovered 108:3 nor the first result. It then
checks the search box emptied and the list shows 108:2 with the on-air dot. Step 30
types `2:25`, waits for its results, then sets the box to `2:255` and sends Enter in
the same page task, before the 220 ms search debounce, so the results on screen are
for the older term. `/output` must show 2:255, never 2:25. Step 31 opens the
**Hadith** tab, drops focus, presses `1` and types `:3`: the Quran tab
takes over and Enter puts Al-Fatihah 1:3 on air. Step 32 types `Kawthar`, then in one
page task sets the box to `Kawtha` and presses Enter before the debounce: the old
results must be dimmed with no highlighted row and a "Searching" status, `/output`
must stay on 1:3 once they land, and a second Enter then presents the first result,
108:1. Step 33 clicks the Present button on a result: that verse goes on air, the box
empties and focus is not left in it, as after Enter. Step 34 opens the **Hadith**
tab, searches `Kafi`, presses ArrowDown once and waits 800 ms, past the debounce
and the corpus-cache update a search causes; the second row must still be highlighted,
where it used to snap back to the first. Step 35 selects 2:1, then five times scrolls the
list so 2:255 is near the top in the same page task as a real click on it, and expects
2:255 to be the selected row, so a row height that changes after the jump (as with
`content-visibility` estimates) would select a neighbour. Step 36 clicks a result, presses
Enter on the Present button the click focused, and expects the search box to be empty.
The header button that opens the output
window is labelled **Output** (its title is `Open the live output window`).

Steps 38 to 51 cover the Queue and which list the arrows follow (#234). Step 38 first presents 2:255 again, since the Library steps leave another verse on air. There is no
Browse or Playlist switch: the last thing picked decides. The Queue panel says so
(`[data-arrows-follow]` reads `library` or `queue`), marks the row the arrows continue
from (`data-queue-row-following`), and the **Next** card names the slide the arrow goes
to. The Queue holds 2:255, 2:260 and 2:262, added from the Library search results' **Add** button
(`scripts/qa/queue-console.ts`), in an order that differs from the Library, so an arrow
that follows the wrong list lands on the wrong verse. Step 39 presses **Next** first, so
**Start** has to change what is on air, and checks focus lands on **Present** after the
pointer click, since Enter on a focused Start would restart the Queue. Step 41 picks a
search result row, which only selects. Steps 43 to 45 click a row's
select button, then remove rows: removing the on-air row keeps its verse on `/output` and
moves only the selection, and an emptied Queue leaves Start disabled with its reason
visible and the arrows on the Library. Every "stays on" check waits 500 ms and then
reads, so a late change is caught. Step 46 adds 2:255 twice and 2:260, presses Enter on a focused **Start**, and checks focus is on
**Present** (not Start), so the next Enter presents and cannot restart the Queue; with row 2
selected Start is disabled and says the Queue is already running. Step 47 relies on the same
queue: from row 2 (a second 2:255) the **Next** card must still name row 3, 2:260; at the last
row, Space on the focused **Next** goes nowhere and focus stays on it, and hovering the disabled **Next** keeps its text at 4.5:1 or better against its fill (the button is
`aria-disabled`, not `disabled`, so keyboard focus is not dropped). The **Next** and
**Previous** buttons carry a Library or Queue tag (`data-arrows-follow`), which steps 39 and
41 assert. The unit tests in `presenter-arrows-follow.test.ts` cover
the transitions this flow cannot reach, such as Start while blanked.

Step 48 reads the tag on both buttons (`data-step-tag`) while the arrows follow the Library and then the Queue, at four widths: the tag must say the right list, lie inside the button and inside the label area (so it cannot overhang or be cut), the reference (`data-step-reference`, as in 2:255) must stay visible, and the tag's text must reach 4.5:1 against its own fill. Step 49 starts a two-row Queue, presses **Next** to 2:260, removes both rows and checks the selection moved to the on-air 2:260 and that **Next** then reaches 2:261 (counting from the older Library pick, 2:253, it would have been 2:254). Step 50 checks the compact Start bar under the stage (`data-queue-start-bar`, shown below 1280px where the Queue is far below the hall) is inside the visible window without scrolling, and that a real click on it starts the Queue and leaves focus on **Present**. Step 51 adds 14 rows with Shift+Enter from the Library search at 1440x900 and checks the last row sits inside the right column's visible area after the column scrolled by itself, with the stage rects and every scroll offset of the stage's ancestors unchanged.

Steps 52 to 61 cover the tab registry (#232). The tabs come from `libraryTabs`
(`services/library-tabs.ts`): Quran, Hadith, Duas and Notices (the temporary **More** tab went with
#233). Alt+1 to Alt+9
switch tabs by physical key (`event.code`). Step 52 presses Alt+2 and Alt+1 with
the cursor in the search box and checks the text is untouched, then sends the event a
Mac produces for Option+2 (`key` is `™`, `code` is `Digit2`) and for Alt+9, which has no
tab, and expects the first to be cancelled (so no symbol is typed) and the second to be left alone. It also types a bare `2` into the
box and expects the digit typed and the tab unchanged. Step 53 (Alt+2, 3, 4, 1, 2 and clicks across Quran, Hadith, Duas and Notices) reads the selection, the
on-air line, `/output` and the stage rects, switches tabs by key and by click, and expects all
of them unchanged. Step 54 opens Hadith (hadith 1 to 5 and "No earlier hadith found"), pages
later to hadith 9 and its end note, then does a real click on hadith 6 and checks the stage and
every scroll offset did not move, only the selection changed, the picked row is the one tab stop,
and Previous and Next name hadith 5 and 7. Enter presents it and the right arrow carries the
output to 7 with the list following. Step 55 opens hadith 4 from a search result: neighbours
must resolve (this was a defect: a hadith in both the library and the fetched cache read as
its own neighbour, so Next said End). Step 56 reads the ids of each tab's results:
Hadith lists only `hadith:` ids and finds no verse for `Kawthar`; Quran and Duas never list one.
Step 57 types `2:255` in Hadith, Duas and Notices and expects the one-line hint, with **Search Quran**
moving to the Quran tab with the text kept and no change to the selection or the hall. Step 58
drops to 390x844 and checks the five tabs wrap onto two rows (#235 replaced #248's sideways scroll: a
cut-off tab is not acceptable on a live console), every tab sits fully inside the strip at one
height, the strip does not scroll (`overflow-x` is not `auto`) and the page does not scroll sideways,
and that Alt+5 and Alt+1 leave all five whole. Step 59 sends the Option+2 event to the prepared text editor and to a button inside the help popover and expects neither cancelled and no tab change. Step 60 clicks hadith 3 (selected, not on air), focuses the paging button, presses Enter twice and expects focus still on that button and the selection, the on-air line and `/output` unchanged. Step 61 reloads with Hadith open, then with the stored tab removed (the selected hadith owns it), then with an unknown stored id, then with Quran stored. `fill ''` is not used to clear the box in these steps: it leaves the app's own query
behind and a tab switch brings it back, so they press the Clear button.

Steps 62 to 68 cover the Duas and Notices tabs (#233). **What the console holds for duas:** the
bundled local corpus has Ziyarat Ashura only (140 passages, `ziyarat:ashura:passage:001` to `140`;
four of them, 107, 114, 124 and 133, are English-only "Instruction" lines) and nine Al-Kafi hadith.
Kumayl and the other reviewed works exist only in the online corpus, so the Duas tab starts at
Ashura line 1 and its empty-search hint says so. Step 62 opens Duas, checks the heading
("Ziyarat Ashura") and that each row shows Arabic and English, does a real click on a line (only the
selection changes, no scroll offset moves), Enter presents it with the citation in the footer, and
Next carries exactly one line. Step 63 opens a line from a search result and checks Next and Previous
name its neighbours, that Duas search lists only `dua:` and `ziyarat:` ids (no verse, no hadith, no
notice), and that searching `Kumayl` finds nothing locally and shows the hint instead of a blank
list. Step 64 presses Alt+3 and Alt+4 from the search box and the Option+4 event in the notice
editor, which must type and not switch tab. Step 65 types a notice in the **Notices** tab: **Add to Queue** adds a Queue row, leaves the
output and the draft alone, and moves no stage rect or ancestor `scrollTop`; **Present now** alone
puts the text on `/output`, the draft stays with a "presented" status, and the **Present now** rect
does not move under the pointer (#243). Step 66 types a draft, switches to Duas and back and between Text and Timer (the text and title
stay), then picks a Quick start over it: a Replace draft or Keep draft prompt appears with focus on
Keep draft; Keep closes it and keeps the text, Replace loads the quick start. A quick start over an
unedited quick start, or over an empty draft, loads without a prompt; over an edited one it asks.
Only **Clear** empties the draft. Step 67 writes a one-minute timer: Add to Queue does not start it,
Present now does and the output reads the exact label followed by a clock of 5:00 or less. Step 68
repeats the Notices and Duas lists at the five sizes and fails if anything in the Library sticks out
or the stage moves while typing. It then scrolls the notice column (never the stage) until Present
now shows, checks nothing covers it, makes a real click on it and fails if any stage rect or scroll
offset moved. Because the tool's own click scrolls a below-the-fold field into view, the step scrolls
the editor into view first, the way an operator would; the app never scrolls the page. At every
size it also fails unless all five tabs sit fully inside the strip at one height with no sideways scroll, and unless opening the Notices and Duas tabs moves neither the stage slots nor the Library box (the strip wraps onto a second row where five tabs do not fit).

Steps 69 to 73 came from the #248 review. Step 69 opens the Replace or Keep prompt from a
Quick start and answers it with Escape, Keep draft and Replace draft: the draft is kept except on
Replace, focus returns to the chip that asked, and an Enter pressed there asks again instead of
presenting. Step 70 presses Enter in the Title, timer label and minutes fields: nothing goes on air
and nothing is queued, until the Present now button is clicked. Step 71 types a draft, reloads and
expects it back under a "Restored your unsent draft" note with nothing on air, then expects it gone
after **Clear**. After **Present now** or **Add to Queue** the editor keeps the draft, and so does the
stored copy, marked as sent: a reload brings it back saying it was already presented or queued. Step 72
stubs the prayer-times request with a prayer 30 minutes ahead, picks it, moves the page clock two hours
on and presses **Present now**: the refusal ("... has already passed") must show in an alert right
under the button, inside the notice column and the window, the "ready" line and badge must be gone, and
`/output` must not change. Step 73 opens Ashura line 107, a rubric ("Instruction")
line, from a search, checks its row carries an Instruction tag and English text only, that selecting
it leaves `/output` alone and that Enter shows its text. Steps 54 and 62 also check that the earlier
end of a list that opens at item 1 reads "Start of …" with no doubt about the connection. Step 63
searches "kafi", which finds Al-Kafi hadith in Hadith and must find nothing in Duas, and "ashura",
which must list Ashura lines only.

Steps 74 to 77 cover Recitations and the set editor (#235). They seed one set (`QA recitation set`, a chorus slide first, then two verses) in the local deck library the output reads (`wilayah-presenter:v3:deck-library`) and reload the console and `/output`, because both read that storage when they mount. Step 74 presses Alt+5, checks the old Tools panel and its table of contents are gone, checks the slide text is in the list, selects the chorus slide (the on-air line and `/output` must not change), presents it and presses the right arrow. For both the chorus slide (empty own lines, text from its chorus) and the verse slide that follows, it reads the lines drawn by the Library row, the console preview and the `/output` frame and fails unless all three are exactly the slide's two lines (before the fix for the chorus source line, which the output frame dropped, `/output` and the preview drew only the translation). Step 75 removes the set from storage after the console loaded, which leaves the console holding a set the output can no longer load: selecting a slide must show the saffron note in the tab and the one-line reason in the Selected card, grey Present (`data-present-blocked`), and neither Enter nor a click may change the on-air line or `/output`. Enter in the Recitations search on a result of that set only selects it: the query stays in the box. Step 76 opens the Recitations tab and **New set** from its header, pastes a set, presses Esc, expects focus back on the button, reopens it and finds the draft, presses the button again to close it, and presses Alt+1 from the header button to leave an open editor for the Quran tab. Step 77 presses **Edit** and expects the set's title and structured text in the builder, then Esc to return focus to **Edit**.

Steps 78 to 80 come from the #235 review. Step 78 puts a verse on air, removes the set from storage, previews slide 1 of the set and presses the right arrow, **Next** and the left arrow: the selection must walk through the set while the on-air line and `/output` stay on the verse, and the Selected card must say why. Step 79 opens **Edit** on the seeded set, which only this browser holds: the editor must say so, offer **Save copy to cloud** and no **Save set**, and refuse the save with the reason cloud saves give (the QA server has no cloud configured, so it reads "not configured"; the signed-out wording is a unit test). Step 80 presents the unedited set from its editor (it must go on air), then changes the first line and presents again: the editor must say the text differs, and the on-air line and `/output` must not change.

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
- `26-console-library.png`: the Library with Al-Baqarah's verses, the selected
  verse inside the list and the on-air dot, Arabic and English readable in each
  row, nothing sticking out of the column.
- `27-console-library-search.png`: results in the place of the verse list, the
  highlighted result outlined, each result with Present and Add buttons.
- `38-console-queue.png` and `39-console-started.png`: the Queue in the right
  column with its rows, **Start** enabled, row 1 marked on air after Start, and
  "Arrows follow: Queue".
- `52-console-hadith-tab.png`: the Hadith tab opened from the keyboard, the stage
  unchanged.
- `54-console-hadith-browse.png`: Al-Kafi chapter heading, hadith 1 to 9 with their text,
  the end note and its Check again button.
- `57-console-quran-reference-hint.png`: the one-line hint under the search box.
- `62-console-duas-browse.png`: the Ashura lines with Arabic and English, the
  selected line inside the list.
- `63-console-duas-kumayl-search.png`: the Kumayl search saying what the console
  holds, not a blank list.
- `65-console-notices.png`: the Notices tab with its editor first, then quick
  starts and the saved-notices section, **Add to Queue** and **Present now** well apart.
- `66-console-notices-replace-prompt.png`: the Replace draft or Keep draft prompt.
- `74-console-recitations.png`: the Recitations tab with the set picker, Edit, the
  caption and the slides with their text, no note, nothing cut at the column edge.
- `75-console-recitation-blocked.png`: the saffron note above the slides, the red
  one-line reason in the Selected card, Present greyed.
- `76-console-editor-set.png`: the set editor in place
  of the list inside the Library, the header button still visible, the stage unchanged.
- `45-console-queue-empty.png`: the empty Queue, Start greyed out with the
  sentence that says why.

## Evidence

Attach `02-output.png`, `10-output.png`, `26-console-library.png` and `39-console-started.png` to the PR, plus
the printed PASS/FAIL lines.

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
- After a cold start Present can open the second tab blank and never navigate it. The
  script handles that in `openOutputWindow`: it polls fresh `tab list` calls for 10
  seconds, then closes the blank tab and clicks the Output button again, up to four
  times. Only if all four fail does the step report `Present opened no /output tab`,
  and then it is worth an app bug report.
- Errors such as `CDP connection closed`, `no response came back`, or a
  first-step `Wait timed out` mean the browser died or agent-browser lost a
  reply, usually from memory pressure. Rerun once before reporting an app bug.

## Teardown

```bash
pnpm qa:server stop --port 5173
```

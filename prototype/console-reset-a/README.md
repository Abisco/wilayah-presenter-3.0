# Console reset, phase A: realistic prototype (variant D, round 2)

Throwaway. Never merges. Branch `prototype/console-reset-a`, built on the #200 prototype branch.
Plan it answers: `docs/plans/console-reset.md` (PR #253), phase 1 "Prototype A, realistic".

Question this prototype answers: **does the simple layout of variant C survive the real feature set
and real content volume?** D keeps C's frame and puts the real thing in it.

Preview: https://prototype-console-reset-a.wilayah-presenter-3-0.pages.dev/prototype/console (tour: `/prototype-tour/`).
Screenshots are also in a secret gist: https://gist.github.com/Abisco/5efb760a3118835251f9fd564ad83b44

Run: `pnpm dev` (or `pnpm qa:server start --port 5491`), then open `/prototype/console`. D is the default.

| Param                            | Values                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `variant`                        | `d` (default), `c`, `b`, `a`. A, B and C are untouched and still reachable.         |
| `view`                           | `console` (default) or `inventory` (every shipped control with its proposed tier)    |
| `budget`                         | `1` shows a one-line budget readout in the top bar                                  |
| `monitors`, `res`, `theme`, `at` | as before. `at=quran:2.254` starts on 2:255. `res=720` shows the 2:282 warning.      |
| `chrome`                         | `open` shows the prototype switcher; it is collapsed to a small button by default   |

The `?more=` param is gone: there is now one form of More display options.

Everything is in `apps/web/src/areas/prototype-console/d/`. Nothing touches `/output`, a session,
storage or a provider. The output is still the look-alike `mock-output.tsx`, not the real renderer.

## Round 2 (owner feedback and walker findings)

| #   | Item                                                                  | Status | What is built                                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Highlight replaces Edit text                                          | DONE   | Selected card, **Highlight**: drag over words or use arrow keys in the text, then a 4 colour palette (keys 1 to 4), ✕ removes a colour (key 0), **Clear highlights** in one place, **Done**/Esc leaves. Marks are ranges over the immutable library text and show on the mock output. The toolbar says "This slide only · live now" when the slide is on air and "shows when presented" otherwise. **Decision taken: it applies live if the slide is on air**, and the On air bar shows "✓ highlight applied". Free text editing is out of D (Notices still take free text). |
| 2   | `+` icon button                                                       | DONE   | 28px `+`, aria-label `Add <ref> to queue`, tooltip "Add to queue", faint always (also on touch), strong on hover, focus, the selected row and the keyboard-highlighted row. Rows reserve room for it, so it never covers text. Same icon on the Selected card header.        |
| 3   | Spacing and hit targets                                               | DONE   | 8px inside a group, 16px between groups (Display has a divider), 12px between action row buttons. Audit script found no visible control under 24px except the two 16px checkboxes, whose 32px labels are the hit target. Buttons are 28 to 36px.                              |
| 4   | Arabic in browse lists                                                | DONE   | Each row: reference, English (left, truncated), first Arabic words (right, RTL), still one line. Hadith and Dua rows too. Search results show the match highlighted in the English snippet, with a narrower Arabic column.                                                       |
| 5   | More display options as an in-place swap                              | DONE   | The right column becomes "Display › More options" with **← Back**. The stage, preview and library stay uncovered, the Queue is hidden, the column scrolls inside itself. Esc or Back returns focus to the opener. Dialog and inline forms and `?more=` are removed.            |
| 6   | Queue move up/down/remove                                             | DONE   | Always visible 28px buttons with tooltip and aria-label, in the row (never over the text, long labels wrap to two lines). **Alt+Up/Alt+Down** on a focused row reorders and keeps focus on it; Delete removes. Drag still works.                                                |
| 7   | Add whole surah, Add range, clearer "Add all"                         | DONE   | **+ Surah** on the surah row (Al-Fatihah is addable as one entry), **+ Chapter** on Hadith, **+ Dua** on Duas. **Range: click a row, shift-click another, then "Add as one entry"**: the range becomes ONE Queue entry that steps through its slides (label `2:4–2:9`).        |
| 8   | Set creation                                                          | DONE   | No syntax: one slide per paragraph. Live preview of the slides, an example to start from, "Start again from the example". Save set, Save and add to queue, Save and present.                                                                                                    |
| 9   | Keyboard highlight versus selected in search                          | DONE   | The keyboard-highlighted result has an outline ring and light fill; the selection is the dark row. They are only the same row if it really is the selection.                                                                                                                    |
| 10  | Help dialog                                                           | DONE   | Real shortcut list, the Queue (entries, Start, Stop, what the arrows follow), the ↩ return button, what Blank and "unblanks" mean, Highlight.                                                                                                                                  |
| 11  | The "Prototype D" pill covering content                               | PARTIAL | Collapsed pill now sits in a reserved space at the right of the shortcut strip. The expanded switcher (`chrome=open`) is a developer overlay and can still cover the bottom of the Queue. I did not move it.                                                                  |
| 12  | State after Undo                                                      | DONE   | Because highlights apply live when the slide is on air, "Clear highlights" changes the hall at once, so there is no stale state. Verified: after Clear on the on-air slide, the chip and the coloured spans are gone.                                                            |
| 13  | Selected card clipping                                                | DONE   | The card scrolls inside itself with a soft edge when there is more text (2:282, Ayat al-Kursi). At 1280x720 the card is small (2 lines visible plus the edge) and in Highlight mode only about 3 Arabic lines show. It scrolls but is tight.                                   |
| 14  | Dua search ranking                                                    | DONE   | A bare number N shows "Line N of <open dua>" first, then "Other matches" below with its own header. Bare numbers no longer match as substrings (no 150 to 159). Unit tested.                                                                                                   |
| 15  | Notices: what goes live                                               | DONE   | A fixed line under the text box: "Goes live: <text>". Present now is still one click.                                                                                                                                                                                           |
| 16  | Start label while running                                             | DONE   | Header reads "Running 2 of 4" with a Stop button; the QUEUE/LIBRARY tag on Previous and Next stays visible.                                                                                                                                                                    |

Other changes in this round: Selected bar drops the word "Selected" under 1360px wide (it reads "NOT ON AIR"),
the 2:282 warning wraps to two lines instead of truncating, the left and right columns are fluid
(`clamp(280px,25vw,350px)` and `clamp(250px,22vw,310px)`) so the stage keeps more room at 1280 and 1024, Space on
a focused button no longer steps the output (the selection stayed put; I could not confirm the button click itself, agent-browser's key press did not activate it), and the inventory has rows for the new controls.

## Round 1 summary (still true)

Real content: all 114 surahs (Al-Baqarah 286), the 9 Al-Kafi hadith the repo has, Dua Kumayl (249), Ziyarat
Ashura (140 with 4 English-only instruction lines), Nudbah, Tawassul, Aal Yasin, Jamia Kabeera, and three
recitation sets (the "Ya Hussain" chorus is in Karbala marshiya), from a lazy generated chunk (206 kB, 52 kB gzip).
One-line rows with 8+ visible, Queue with no header paragraph and a one-line empty state, one status line each,
four tabs on one row with Recitations folded into Duas as a Sets group, Notices as text box + Add to Queue +
Present now (rest behind More), Display = Live tier only with text size at the top, quiet top bar, plus the
baseline walkthrough fixes (arrow-follow tag that Present notice does not change, labels that show targets,
per-tab search, named swatches, unsaved sets explained). Kept from C: the stage never moves, Selected versus On air,
Present in the same place, `Alt+1..4`, `B`, arrows, `Enter`, `Alt+Q/W/E/R`, the fixed warning slot for #217.

## Measured budget (agent-browser, `measure.sh`, run after the last layout change)

"Controls" counts visible buttons, inputs, selects and textareas. "Chrome" leaves out list rows (each row is now two
controls: the row and its `+`). Single monitor, Al-Baqarah in the Quran tab unless stated. No column scrolled in any
state at any size (column scrollHeight equals clientHeight everywhere).

| State                      | Chrome controls, rendered | Library rows visible | Tab rows |
| -------------------------- | ------------------------- | -------------------- | -------- |
| Quran (Al-Baqarah)         | 34                        | 20 / 14 / 16         | 1        |
| Hadith                     | 33                        | 9 of 9               | 1        |
| Duas (Kumayl)              | 35                        | 19 / 13 / 15         | 1        |
| Notices                    | 35                        | n/a                  | 1        |
| Notices with More open     | 44                        | n/a                  | 1        |
| Quran with a queue of 4    | 34                        | 20 / 14 / 16         | 1        |
| Highlight open             | 39                        | 20 / 14 / 16         | 1        |
| More display options open  | 58 (48 / 38 / 39 on the first screen) | 20 / 14 / 16 | 1   |

Rows visible are listed for 1440x900 / 1280x720 / 1024x768. For comparison, shipped main (round 1 measurement):
66 chrome controls, a right column that scrolls (3,595px in 820), 2 tab rows, 7 rows. Variant C: 25 chrome controls.

Stage rectangle, identical in every state listed above at each size:

| Viewport  | Stage rect (x,y wxh) |
| --------- | -------------------- |
| 1440x900  | 374,100 732x412      |
| 1280x720  | 344,100 630x354      |
| 1024x768  | 304,100 446x251      |

The rect did not change with More open, Highlight open, Notices, a queue of four or the 2:282 warning.
(The stage is wider than in round 1 at 1280 and 1024 because the side columns are fluid now.)

Proposed budget for the plan, from these numbers: at most 36 non-row controls at rest in a library tab, at most 46
with Notices More open, at most 60 in total with More display options open (it replaces the Queue and Display),
at least 8 library rows visible at 1280x720 (14 measured), one tab row, no column scroll in any of these states,
an identical stage rect.

## Feature inventory (`?view=inventory`)

90 rows: 39 Live, 12 In context, 28 Setup, 11 Cut candidate; 63 built, 11 mock, 5 not built, 11 dropped. Rows for the round 2 controls were added or changed (Highlight, + icon,
whole surah and range, Back from More, Edit text and free-text editing marked as dropped). Each row has a decision
dropdown saved in the browser and **Copy decisions**. Controls that do not fit a tier or are not built: Follow room
options, picture-in-picture (not found on shipped main), Notice language and layout, set type and details.

## What is NOT verified

- No operator walkthrough was run by me. Round 2 behaviour was checked by driving agent-browser: keyboard
  highlighting (arrow keys then a colour key), a programmatic text selection standing in for a mouse drag (real
  pointer drag not tried), Clear highlights on the on-air slide, shift-click range, + Surah, + Chapter, Alt+Up on a
  queue row (dispatched as a synthetic keyboard event, because agent-browser drops modifiers), More swap with Esc and
  focus return, the Dua search ranking, set editor preview, help.
- The output is the mock. Highlight colours are drawn on the mock output only; the real renderer, text fit with marks
  and the dual-window output are not touched. Marks are not saved anywhere (they live in the page).
- Only Chromium. Dark theme looked at, not audited. 390x844 scrolls and is not a target.
- Only 9 hadith exist locally, so the Hadith list is short.
- The preview URL was fetched, not driven. All measurements are from the local dev server.

## Open decisions for the owner

1. Highlight applies live when the slide is on air (chosen). The alternative is an explicit "Show" step.
2. A range is one Queue entry (chosen). The alternative is adding each verse as its own row.
3. The `+` is always faintly visible (chosen). It costs one control per row in the budget count.
4. Whether the px size select can go, leaving − and +.
5. Per-control cuts from the inventory, Follow room placement, Recitations folded into Duas.
6. The expanded prototype switcher (`chrome=open`) still overlays the bottom right.

## What still looks heavy (honest list)

- The action row: two snippets, two tags and two key hints in 56px.
- The Selected card is small at 1280x720: in Highlight mode about three lines of Arabic show before scrolling.
- Display is still about 15 controls before More. The Duas tab has a select, a + Dua button, New set and a hint row.
- Rows are dense: reference, English, Arabic, `+` in 300 to 350px. English gets about 10 to 18 characters.
- More display options has 40+ controls in a 300px column; it scrolls inside itself.
- The right column below the Queue is empty at rest; the Notices tab is mostly empty.

## Files

`d/` (the prototype): `variant-d.tsx` (shell, top bar, help), `library.tsx` and `dua-picker.tsx`, `row.tsx`, `centre.tsx`
(status, stage, actions, warning), `selected-card.tsx` (Highlight), `marks.ts` and `marked-text.tsx`, `output.tsx`,
`right-column.tsx`, `display-panel.tsx` (Display and More options), `more-display.tsx`, `queue-panel.tsx`,
`notices-tab.tsx`, `set-editor.tsx`, `model.ts` and `look.ts`, `corpus.ts` (+ tests), `inventory*`, `budget*`.
`build-fixtures.ts` regenerates the corpus chunk. `measure.sh <port>` prints the budget JSON for every state at 1440x900,
1280x720 and 1024x768. `tour.sh <port> <out-dir>` takes the d-series tour (d01 to d27).

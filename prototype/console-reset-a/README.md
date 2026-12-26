# Console reset, phase A: realistic prototype (variant D, round 3)

Throwaway. Never merges. Branch `prototype/console-reset-a`, built on the #200 prototype branch.
Plan it answers: `docs/plans/console-reset.md` (PR #253), phase 1 "Prototype A, realistic".

Question this prototype answers: **does the simple layout of variant C survive the real feature set
and real content volume?** D keeps C's frame and puts the real thing in it.

Preview: https://prototype-console-reset-a.wilayah-presenter-3-0.pages.dev/prototype/console (tour: `/prototype-tour/`).
Screenshots are also in a secret gist: https://gist.github.com/Abisco/5efb760a3118835251f9fd564ad83b44

Run: `pnpm dev` (or `pnpm qa:server start --port 5491`), then open `/prototype/console`. D is the default.

| Param                            | Values                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `variant`                        | `d` (default), `c`, `b`, `a`. A, B and C are untouched and still reachable.       |
| `view`                           | `console` (default) or `inventory` (every shipped control with its proposed tier) |
| `budget`                         | `1` shows a one-line budget readout in the top bar                                |
| `monitors`, `res`, `theme`, `at` | as before. `at=quran:2.254` starts on 2:255. `res=720` shows the 2:282 warning.   |
| `chrome`                         | `open` shows the prototype switcher; it is collapsed to a small button by default |

The `?more=` param is gone: there is now one form of More display options.

Everything is in `apps/web/src/areas/prototype-console/d/`. Nothing touches `/output`, a session,
storage or a provider. The output is still the look-alike `mock-output.tsx`, not the real renderer.

## Round 3 (owner decisions and walker findings)

Owner decisions:

| #   | Decision                                                                                        | Status | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Hadith rows: number and chapter on the left, English on the right and not cut at ~15 characters | DONE   | Left reads `Ch 1 · H3`. The English text takes all the remaining width on one line (about 40 characters at 1440px). **Hadith rows no longer show the Arabic**, because the Arabic of a hadith row is the narrator chain; that is how English gets the room. Quran and Dua rows still show the first Arabic words. Hadith English is the matn (text after "the following"), not the chain. Search finds the matn, and a chain-only match shows the full English. |
| 2   | Queue stays visible while More is open                                                          | DONE   | More replaces only the Display part. Queue with Start is below it (about 144px tall while More is open, scrolls inside itself).                                                                                                                                                                                                                                                                                                                                 |
| 3   | Return chip "↩ Back to 1:4" must not end the run                                                | DONE   | The chip reads `↩ Back to 2:255` and the run position is kept. Checked: Start, ArrowRight (Running 2 of 4), present a notice, click the chip, still Running 2 of 4, ArrowRight gives Running 3 of 4.                                                                                                                                                                                                                                                            |
| 4   | One background control, fixed built-in set                                                      | DONE   | Visual style, Background image and Custom background colour are gone from More. Display has one "Background · name" swatch row: Black, Chroma green, Navy, White plus three built-in gradients (Minaret dusk, Green dome, Calligraphy). No upload, no saved or cloud backgrounds. The four presets (Karbala dark and so on) moved into "Box and text colours" as Colour presets.                                                                                |
| 5   | Selected card never one clipped line                                                            | DONE   | The card has a minimum height. At 1280x720 it is 509x186 and shows the reference, the Arabic and the English at the same time: Arabic and English are two separate scroll areas (Arabic up to 58% of the card), so a long hadith still shows about 2 English lines under 3 Arabic lines. A "more" pill shows when either part overflows. To pay for it the stage is smaller (below). Library rows stayed at 15.                                                 |

New asks:

| #   | Ask                 | Status | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A   | Highlight workspace | DONE   | "Highlight" on the Selected card swaps the right column in place (Back, Esc, Done; no popup). Large Arabic (24px) with English under it, each scrolls on its own. Toolbar: Gold, Green, Red, Blue and Clear. Each has a dot, a visible name, an aria-label (`Gold highlight`) and a tooltip with its key. Buttons are 32px high with 8px gaps, so at ~300px wide the row wraps to two rows. Hint "Select words, then pick a colour" until a selection exists, then `Selected: "…"`. The header says "On air · live" or "Not on air". Drag and keyboard selection both work; marks go live when the slide is on air. Queue stays visible.                                 |
| B   | Queue drag and drop | DONE   | Native HTML5 drag on every row with a green drop line. Each row has a ⠿ grip button. Keyboard: focus the grip, Space lifts, Up/Down moves, Space/Enter drops, Esc cancels, blur cancels; an `aria-live` region announces "Moved 2:1. Position 3 of 5." **The ↑/↓ arrow buttons were dropped** because the grip covers keyboard and pointer, which also frees room in the row. Alt+Up/Down on the label still works. × is 28px; removing shows "Removed … Undo" inline for 5 seconds and Undo restores the original position. Buttons 28px, gaps 8px. A bug where a drop reordered twice (the drop event bubbled to the list) was found by driving a real drag and fixed. |

Walker findings:

| Finding                                              | Status                    | What happened                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Explain "+ Surah" in the queue row                   | DONE                      | `Al-Baqarah (whole surah, 286 verses)`, `Al-Kafi chapter (9 hadith)`, `Dua Kumayl (whole dua, 249 slides)`, ranges `2:4–2:9 (6 slides)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Named colour dots                                    | DONE                      | Covered by A.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| "Prototype D" pill overlapping bottom-right controls | DONE for D                | In D the pill now sits in the top bar's empty area, not at the bottom right. Checked that no control intersects it at 1440x900, 1280x720, 1024x768 and 800x600. At 390px wide it covers the Output and Account buttons (not a target size). A, B and C keep the old bottom-right pill. The expanded switcher (`chrome=open`) is placed the same way and can cover the top bar while open.                                                                                                                                                                                                                    |
| ArrowRight after a click did nothing                 | NOT REPRODUCED            | Checked in the browser: after Start, after clicking a library row, ArrowRight steps (2:2, then 2:7 and 2:8, and Running 2 of 4 in the Queue). The round 2 change that ignores Space on a focused button is the only related change. I could not find the cause of the walker's observation.                                                                                                                                                                                                                                                                                                                  |
| Long-hadith output printed ~7px                      | DONE (prototype proposal) | The mock output no longer shrinks below 26px Arabic and 18px English at 1080p (scaled for 720 and 768). When that is not enough it shows part 1, a fade, a red "Part 1 of about N · continues" badge, and the warning under the action row says "Too long for one slide (about N parts). The output shows part 1." with Full, Arabic only and English only. **The real app has no pagination (it has a 12px floor and below-floor steps), so the split is a proposal for the owner to approve, not existing behaviour.** The three hadith that fit now print at readable sizes; 2:282 shows "about 2 parts". |
| Faint `+` looked disabled                            | DONE                      | `+` is always an outlined square with a dark glyph (the muted token #5f6972 on the white button surface #fffdfa is 5.5:1, computed from the token values, not sampled from pixels; ink on a selected row). It no longer fades. Only the inverted fill appears on hover and focus.                                                                                                                                                                                                                                                                                                                            |

## Round 2 (owner feedback and walker findings)

| #   | Item                                          | Status  | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | --------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Highlight replaces Edit text                  | DONE    | Selected card, **Highlight**: drag over words or use arrow keys in the text, then a 4 colour palette (keys 1 to 4), ✕ removes a colour (key 0), **Clear highlights** in one place, **Done**/Esc leaves. Marks are ranges over the immutable library text and show on the mock output. The toolbar says "This slide only · live now" when the slide is on air and "shows when presented" otherwise. **Decision taken: it applies live if the slide is on air**, and the On air bar shows "✓ highlight applied". Free text editing is out of D (Notices still take free text). |
| 2   | `+` icon button                               | DONE    | 28px `+`, aria-label `Add <ref> to queue`, tooltip "Add to queue", faint always (also on touch), strong on hover, focus, the selected row and the keyboard-highlighted row. Rows reserve room for it, so it never covers text. Same icon on the Selected card header.                                                                                                                                                                                                                                                                                                        |
| 3   | Spacing and hit targets                       | DONE    | 8px inside a group, 16px between groups (Display has a divider), 12px between action row buttons. Audit script found no visible control under 24px except the two 16px checkboxes, whose 32px labels are the hit target. Buttons are 28 to 36px.                                                                                                                                                                                                                                                                                                                             |
| 4   | Arabic in browse lists                        | DONE    | Each row: reference, English (left, truncated), first Arabic words (right, RTL), still one line. Hadith and Dua rows too. Search results show the match highlighted in the English snippet, with a narrower Arabic column.                                                                                                                                                                                                                                                                                                                                                   |
| 5   | More display options as an in-place swap      | DONE    | The right column becomes "Display › More options" with **← Back**. The stage, preview and library stay uncovered, the Queue is hidden, the column scrolls inside itself. Esc or Back returns focus to the opener. Dialog and inline forms and `?more=` are removed.                                                                                                                                                                                                                                                                                                          |
| 6   | Queue move up/down/remove                     | DONE    | Always visible 28px buttons with tooltip and aria-label, in the row (never over the text, long labels wrap to two lines). **Alt+Up/Alt+Down** on a focused row reorders and keeps focus on it; Delete removes. Drag still works.                                                                                                                                                                                                                                                                                                                                             |
| 7   | Add whole surah, Add range, clearer "Add all" | DONE    | **+ Surah** on the surah row (Al-Fatihah is addable as one entry), **+ Chapter** on Hadith, **+ Dua** on Duas. **Range: click a row, shift-click another, then "Add as one entry"**: the range becomes ONE Queue entry that steps through its slides (label `2:4–2:9`).                                                                                                                                                                                                                                                                                                      |
| 8   | Set creation                                  | DONE    | No syntax: one slide per paragraph. Live preview of the slides, an example to start from, "Start again from the example". Save set, Save and add to queue, Save and present.                                                                                                                                                                                                                                                                                                                                                                                                 |
| 9   | Keyboard highlight versus selected in search  | DONE    | The keyboard-highlighted result has an outline ring and light fill; the selection is the dark row. They are only the same row if it really is the selection.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 10  | Help dialog                                   | DONE    | Real shortcut list, the Queue (entries, Start, Stop, what the arrows follow), the ↩ return button, what Blank and "unblanks" mean, Highlight.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 11  | The "Prototype D" pill covering content       | PARTIAL | Collapsed pill now sits in a reserved space at the right of the shortcut strip. The expanded switcher (`chrome=open`) is a developer overlay and can still cover the bottom of the Queue. I did not move it.                                                                                                                                                                                                                                                                                                                                                                 |
| 12  | State after Undo                              | DONE    | Because highlights apply live when the slide is on air, "Clear highlights" changes the hall at once, so there is no stale state. Verified: after Clear on the on-air slide, the chip and the coloured spans are gone.                                                                                                                                                                                                                                                                                                                                                        |
| 13  | Selected card clipping                        | DONE    | The card scrolls inside itself with a soft edge when there is more text (2:282, Ayat al-Kursi). At 1280x720 the card is small (2 lines visible plus the edge) and in Highlight mode only about 3 Arabic lines show. It scrolls but is tight.                                                                                                                                                                                                                                                                                                                                 |
| 14  | Dua search ranking                            | DONE    | A bare number N shows "Line N of <open dua>" first, then "Other matches" below with its own header. Bare numbers no longer match as substrings (no 150 to 159). Unit tested.                                                                                                                                                                                                                                                                                                                                                                                                 |
| 15  | Notices: what goes live                       | DONE    | A fixed line under the text box: "Goes live: <text>". Present now is still one click.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 16  | Start label while running                     | DONE    | Header reads "Running 2 of 4" with a Stop button; the QUEUE/LIBRARY tag on Previous and Next stays visible.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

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

## Measured budget (agent-browser, `measure.sh`, run on the round 3 code)

Counting rule: "chrome controls" are visible buttons, inputs, selects and textareas that are not inside a library row
or a queue row (each library row is two controls: the row and its `+`; each queue row is three: label, grip, ×). Single
monitor, Al-Baqarah in the Quran tab unless stated. No column scrolled in any state at any size (column scrollHeight
equals clientHeight everywhere).

| State                     | Chrome controls | Library rows visible 1440x900 / 1280x720 / 1024x768 |
| ------------------------- | --------------- | --------------------------------------------------- |
| Quran (Al-Baqarah)        | 37              | 20 / 15 / 16                                        |
| Hadith                    | 36              | 9 of 9                                              |
| Duas (Kumayl)             | 38              | 19 / 13 / 15                                        |
| Notices                   | 38              | n/a                                                 |
| Notices with More open    | 47              | n/a                                                 |
| Quran with a queue of 4   | 37              | 20 / 15 / 16                                        |
| Highlight workspace open  | 27              | 20 / 15 / 16                                        |
| More display options open | 47              | 20 / 15 / 16                                        |

The counts are 3 to 4 higher than round 2 (34 for Quran). I did not trace which controls account for it. Against the
round 2 proposed budget, Quran at rest (37 against 36) is over by one; the More-open total (47 against 60) is well inside it.

Stage rectangle, identical in every state listed above at each size:

| Viewport | Stage rect (x,y wxh) | Round 2 stage |
| -------- | -------------------- | ------------- |
| 1440x900 | 401,96 720x405       | 732x412       |
| 1280x720 | 429,96 509x286       | 630x354       |
| 1024x768 | 324,96 416x234       | 446x251       |

**Cost of ask 5:** the stage is smaller at 1280x720 (509 instead of 630 wide). The stage width is now
`min(720px, 100vw - 38rem, (100dvh - 27.1rem) * 16/9)`, so it gives height to the Selected card on short screens. The
rect did not change with More open, Highlight open, Notices, a queue of four or the 2:282 warning.

At 1280x720 the Selected card is 509x186 (and the library shows 15 rows). If the owner prefers a bigger stage, the
cheap choice is a shorter card; the card minimum is the thing that is traded.

## Feature inventory (`?view=inventory`)

92 rows: 41 Live, 12 In context, 28 Setup, 11 Cut candidate; 64 built, 10 mock, 5 not built, 13 dropped. Round 3 rows changed or added: Highlight workspace, queue grip reorder, undo, the return chip, the merged background control (Visual style, Background image and Custom colour are now dropped). Each row has a decision
dropdown saved in the browser and **Copy decisions**. Controls that do not fit a tier or are not built: Follow room
options, picture-in-picture (not found on shipped main), Notice language and layout, set type and details.

## What is NOT verified

- No operator walkthrough was run by me (the parent runs it).
- Queue drag: one real pointer drag was driven with agent-browser's drag command (two drops, correct order after the
  fix). The mid-drag screenshot uses the keyboard lift state, because the browser tool cannot hold a native drag open.
  Touch drag is not tried (HTML5 drag does not fire on touch in most browsers).
- Highlight: mouse selection is a programmatic Range plus a mouseup event, not a real pointer drag. Keyboard
  selection was exercised in round 2 and its code is unchanged.
- Space on the grip is pressed with agent-browser (it worked here). Alt+Up/Down is only checked in round 2.
- The ArrowRight-after-click finding could not be reproduced, so no fix was made.
- The output is the mock. Highlight colours and the "Part 1 of N" badge are drawn on the mock output only; the real
  renderer, real text fit and the dual-window output are untouched. Pagination is a proposal.
- The pill at 390px wide covers the Output and Account buttons. Not a target size.
- Only Chromium. Dark theme looked at, not audited. Only 9 hadith exist locally.
- Warning text at 1280x720 is two lines of 12px in a 32px slot; seen in a screenshot only for 2:282.
- The preview deploy is checked by status code, not driven. All measurements are from the local dev server.

## Open decisions for the owner

1. Highlight applies live when the slide is on air (chosen). The alternative is an explicit "Show" step.
2. A range is one Queue entry (chosen). The alternative is adding each verse as its own row.
3. Is "Part 1 of N" splitting wanted at all? The real app has no pagination. The alternative is the real app's tiny
   text with the warning. This is a new feature, not parity.
4. Stage size versus Selected card height at 1280x720 (509 wide stage now, 630 before).
5. Hadith rows drop the Arabic. Quran and Dua rows keep it. Is that right?
6. Whether the px size select can go, leaving − and +.
7. Per-control cuts from the inventory, Follow room placement, Recitations folded into Duas.

## What still looks heavy (honest list)

- The Highlight toolbar wraps to two rows at about 300px (Gold, Green, Red / Blue, Clear).
- The Selected card at 1280x720 is 186px: fine for most verses, scrolling for long ones.
- Display is about 15 controls before More. The Duas tab has a select, a + Dua button, New set and a hint row.
- Rows are dense: reference, English, Arabic, `+` in about 320px; English gets about 20 characters on a Quran row.
- More display options has 40+ controls in a 300px column; it scrolls inside itself.
- Notices tab is mostly empty space.

## Files

`d/` (the prototype): `variant-d.tsx` (shell, top bar, help), `library.tsx` and `dua-picker.tsx`, `row.tsx`, `centre.tsx`
(status, stage, actions, warning), `selected-card.tsx`, `highlight-workspace.tsx` (Highlight), `use-panel.ts`, `marks.ts` and `marked-text.tsx`, `output.tsx`,
`right-column.tsx`, `display-panel.tsx` (Display and More options), `more-display.tsx`, `queue-panel.tsx`,
`notices-tab.tsx`, `set-editor.tsx`, `model.ts` and `look.ts`, `corpus.ts` (+ tests), `inventory*`, `budget*`.
`build-fixtures.ts` regenerates the corpus chunk. `measure.sh <port>` prints the budget JSON for every state at 1440x900,
1280x720 and 1024x768. `tour.sh <port> <out-dir>` takes the d-series tour (d01 to d31).

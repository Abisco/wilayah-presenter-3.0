# Console reset, phase A: realistic prototype (variant D, round 11)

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

## Round 11 (dust-up before Phase B: strips, queue names, refresh, second monitor)

Tour shots `d76` to `d78`, plus four Phase B composites `d72` to `d75` (console left, Output window right; made by hand from the run below, not by `tour.sh`). No change to rows, dividers, the hover card or the stage. Measured with `measure.sh` (unchanged):

| Viewport | Quran rows | Hadith rows | Duas rows | Stage rect     | Chrome controls (Quran / Hadith / Duas / Notices+More) |
| -------- | ---------- | ----------- | --------- | -------------- | ------------------------------------------------------ |
| 1440x900 | 15 of 286  | 9 of 9      | 14 of 249 | 446,92 720x405 | 34 / 33 / 35 / 44                                      |
| 1280x720 | 11         | 9           | 10        | 397,92 609x343 | 34 / 33 / 35 / 44                                      |
| 1024x768 | 12         | 9           | 11        | 334,92 416x234 | 34 / 33 / 35 / 44                                      |

More display options open: 44 chrome controls of 46 at 1440x900 (39 of 46 at the two smaller sizes, as before).

1. **Strips (`centre.tsx`).** The name wins. Below 1440px the "marked" tag is a check icon (`aria-label="marked"`, title says what it means) and the Back chip loses "Back to"; below 1100px the On air word is visually hidden (the green dot stays) and the Back chip is the arrow only (aria-label still names the target); names are 12px there. Checked with "Dua Kumayl · Line 12" and an orange mark: at 1024x768 the On air name and the Selected name (with its label) show in full, at 1280x720 and 1440x900 too (`d76`). The long "Al-Baqarah · 2:255" is shorter than that name. Not checked: the Back chip together with a mark at 1024x768 (I could not get the chip up in that script; the layout rule is the same `truncate` on the name, but it was not seen).
2. **Queue entries are one line.** `queue-label.ts` has a short form (`Al-Fatihah · all 7`, `Dua Kumayl · all 249`, `Al-Kafi chapter · 9`, `Hadith 2 · Seeking knowledge is obl…`, `Notice · Maghrib in 10 minutes…`) used for the row, with `truncate` in place of the two-line clamp. The full form (`Al-Fatihah (whole surah, 7 verses)`, the whole hadith gist) goes into the hover card (`name`). Shown in `d77`. The aria labels of the Go here and × buttons still use the short form.
3. **Queue with More display options open.** The Queue keeps `h-56` (224px, was 144px) and the More body scrolls inside its panel. Measured with `QUEUE-MORE` lines in `measure.sh` (`queue-more.js`): queue 224px, Start visible at all three sizes; fully visible entries of 4: 3 at 1440x900 and 4 at 1280x720 and 1024x768. While a run is active (status line adds about 28px) the screenshot at 1280x720 shows 3 entries plus Stop.
4. **Refresh restores the session.** `d/persist.ts`. sessionStorage `wp-proto-d-state` holds cursor, live, blank, layout, background, sizes, Arabic/English toggles, look, Queue, run position (`activeEntry`), selected entry, return-to, created sets and notices, marks and their Undo history. The Notices draft text, type and minutes are in `use-session-state.ts`. An explicit `?at=` is a fresh start (the tour and `measure.sh` rely on it). Restore marks nothing special. Verified by reloading mid-run (below) and reloading a typed notice draft.
5. **Second monitor.** The header **Output** link opens `/prototype/output` in a window named `wilayah-prototype-output` (reusing it if open). `output-page.tsx` shows only the mock hall, black page, 16:9 frame fitted to the window, no chrome. It reads the last hall state from localStorage `wp-proto-d-output` in the `useState` initializer (before first paint) and follows a BroadcastChannel with a `storage` event as a fallback. There are no web fonts in the prototype (system fonts), so there is no font flash; the page refits once `document.fonts.ready` resolves. `Help` has an Output window topic.
6. **Notice flow** ran as step d below.

Tests: `d/persist.test.ts` (restore, fresh start with `?at=`, unknown sequence, damaged storage, output state).

### Phase B run (scripted evening)

Method: agent-browser, one session with two tabs. Tab 1 is the console at 1440x900, tab 2 is `/prototype/output` at 1280x720 (`tab keep live` so the background tab keeps receiving). Keys are real key presses (`press`), clicks are real pointer clicks (an element is tagged, then `click`); the only non-pointer actions are setting the Dua select and the Surah select, and the text selection for marks (a Range, then `mouseup`). After each step the console strips and Queue line were read from the DOM and the Output window text, font sizes, colours and a screenshot were compared. The Output text is the slide text as the mock hall renders it.

| Step | Keys / clicks                                                                                                             | Console result                                                                                     | Output window result                                                   | Pass |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---- |
| a1   | click search, type `2:255`, Enter                                                                                         | Selected: Al-Baqarah 2:255, "not on air", On air still 1:1                                         | still 1:1                                                              | pass |
| a2   | Enter                                                                                                                     | On air 2:255                                                                                       | 2:255 (Ayat al-Kursi, footer Al-Baqarah)                               | pass |
| b1   | click Previous `← 2:255`, click Next `2:256 →`                                                                            | On air 2:255, then 2:256                                                                           | 2:255, then 2:256                                                      | pass |
| b2   | ArrowRight                                                                                                                | On air 2:257                                                                                       | 2:257                                                                  | pass |
| c1   | Duas tab, row 1 play button                                                                                               | On air Dua Kumayl · Line 1                                                                         | Line 1, footer "Line 1 of 249" (`d72`)                                 | pass |
| c2   | Hadith tab, row 2 play button                                                                                             | On air Al-Kafi · Hadith 2                                                                          | Hadith 2, footer Al-Kafi, Book of Knowledge                            | pass |
| d1   | Quran search `2:255`, Enter twice                                                                                         | On air 2:255                                                                                       | 2:255                                                                  | pass |
| d2   | Notices tab, type "Maghrib in 10 minutes", click Present now                                                              | On air "Maghrib in 10 minutes · Notice", chip "Back to 2:255"                                      | the notice text only, "Announcement" (`d73`)                           | pass |
| d3   | click Back to                                                                                                             | On air 2:255, chip gone                                                                            | 2:255                                                                  | pass |
| e1   | press `b`                                                                                                                 | On air Blank                                                                                       | empty black page (screenshot all black)                                | pass |
| e2   | press `b`                                                                                                                 | 2:255 back on air                                                                                  | 2:255                                                                  | pass |
| e3   | press `b`, press ArrowRight                                                                                               | Blank, then On air 2:256 (arrow unblanks and steps)                                                | empty, then 2:256                                                      | pass |
| e4   | press `b`, Duas tab, row 3 play button                                                                                    | Blank, then On air Kumayl line 3                                                                   | empty, then line 3 text                                                | pass |
| f1   | build Queue: Quran tab `+ Surah` (Al-Fatihah), Duas row 1 `+`, Hadith row 2 `+`, Notices type + Add to Queue; click Start | `Queue · 4`, `Running 1/4 · verse 1 of 7`, On air 1:1                                              | 1:1                                                                    | pass |
| f2   | ArrowRight, ArrowRight                                                                                                    | `verse 3 of 7`, On air 1:3                                                                         | 1:3                                                                    | pass |
| f3   | Duas tab, row 8 play button mid-run                                                                                       | On air Kumayl line 8, Queue header `Resume 1/4`, chip "Back to 1:3"                                | Kumayl line 8                                                          | pass |
| f4   | click Resume                                                                                                              | `Running 1/4 · verse 3 of 7`, On air 1:3                                                           | 1:3 (run place kept, not entry 1)                                      | pass |
| f5   | press Shift+ArrowRight (skip entry)                                                                                       | `Running 2/4`, On air Kumayl line 1                                                                | Kumayl line 1                                                          | pass |
| g1   | click Arabic larger twice, English smaller once                                                                           | 50px and 28px                                                                                      | Arabic 50px, English 28px (computed) (`d74` set)                       | pass |
| g2   | click Full, click the green swatch                                                                                        | Full, "Chroma green"                                                                               | full-bleed green page (rgb 0,177,64), text centred (`d74`)             | pass |
| g3   | click Lower third, click black                                                                                            | Lower third, Black                                                                                 | lower third on black                                                   | pass |
| g4   | select words 0-8 and 12-16 of the English line, click Orange highlight, then Green highlight                              | On air strip shows "✓ marked"                                                                      | "O Allah," orange (204,85,0), "ask You" green (0,133,95) (`d75`)       | pass |
| g5   | click Undo                                                                                                                | one mark left                                                                                      | only the orange mark left                                              | pass |
| h1   | step ArrowRight (Hadith 2, entry 3), reload the console tab                                                               | same: `Running 3/4`, Hadith 2 on air, 50px and 28px, Queue entries and order, the green On air bar | unchanged, no DOM mutation during the reload                           | pass |
| h2   | ArrowLeft after the reload                                                                                                | On air Kumayl line 1, still "✓ marked" (orange mark kept), `Running 2/4`                           | line 1 with the orange mark                                            | pass |
| h3   | reload the Output tab                                                                                                     | n/a                                                                                                | text present at the first read after load (159 characters), same slide | pass |
| h4   | press `b`, reload console, reload Output, press `b`                                                                       | Blank kept after reload, then unblank                                                              | empty after its reload, then the slide                                 | pass |
| h5   | open a third tab on `/prototype/output` while live                                                                        | n/a                                                                                                | first read already shows the slide                                     | pass |
| i    | typed "Draft: dinner after Isha" in Notices, reload console                                                               | draft text restored                                                                                | n/a                                                                    | pass |

**Mismatches found: none between console and Output window.** Things that went wrong in the run itself, none in the app:

- My first "Next" click matched a library row that also contained "2:256", which (correctly) only selected it. I redid step b with the real Next button.
- There is no Gold highlight: the palette is Orange, Green, Purple, Blue, so g4 used Orange and Green.
- "Arabic +4 and English -2" is two clicks of 2px and one click of 2px.
- The frame fit (Output window 1280x720, 16:9) gives the same text proportion as the console stage: Arabic line 41.5% of the frame width in the stage (266 of 640) and 41.6% in the Output window (532 of 1280).

Not verified: a real second monitor and dragging the window across monitors; OBS cropping the Output window; full screen on a real display; Safari and Firefox (BroadcastChannel and `storage` fallback were only exercised in Chromium); whether the window opens at a usable size from the link on a real desktop (the link only names the window); two separate browsers or profiles (separate agent-browser sessions do not share storage, so state sharing needs one browser profile, as it would in reality); fonts (the prototype has no web fonts, so the "no font flash" rule is met by construction, not by a slow-font test); a visual check of the empty first paint of a reload (read as text right after load, not filmed); the Back chip together with a mark at 1024x768.

## Round 10 (second operator walkthrough of round 9)

Tour shots `d62` to `d71`; `d31` (Help) and the Queue shots were retaken.

**High**

1. **Clicking a Queue entry only previews it.** New `selectedEntry` state (blue-grey highlight) is separate from the run (`activeEntry`,
   the header) and from the hall (green bar and dot). Resume n/m now appears only after ▶ on a library row, a notice or another
   interruption while a run is active. Moving the run to an entry is explicit: the entry's own ▶ "Go here" (on hover, focus and the selected
   entry), Enter on the selected entry, or Enter/Present while an entry is selected. `d62`, `d63`.
2. **Undo is inside the formatting bar** (after Clear, only when there is something to undo), as well as Ctrl/Cmd+Z and the header
   Undo. On narrow cards the bar moves to its own row under the reference and its buttons shrink to 24px below 1100px wide. `d64`.

**Medium**

3. **Enter in the search box:** the first Enter selects the result and keeps the text, with the hint "Selected. Enter again presents". A second
   Enter on the same, unchanged text presents it. Typing, Esc or another selection resets it. Shift+Enter still adds to the Queue. `d69`.
4. **Skip entries:** while a run is active (running or paused) a status line under the Queue header reads "Running 2/2 · verse 3 of 7" and has
   ⏮ ⏭ buttons (tooltips and aria-labels; Shift+Left and Shift+Right). They go on air like Next. The line costs 28px of Queue height while a run
   is active. The prototype's Shift+Arrow variant switcher is switched off on D (use the pill). `d66`.
5. **Green means on air on the row too:** a library row or Queue entry that is on air has a green 4px bar (plus the dot in the library). Selected is the
   blue-grey tint, bar and edge. When both, the tint and edge stay blue-grey and the bar turns green. `d67`, `d68`.

**Also**

6. **Selected card header:** the reference is never truncated. "Formatting: 4 marks" became "4 marks", the + is pinned top right, and
   the marks summary or the bar drops to a second row when it does not fit. `d65`.
7. **Low:** Help says Alt+Q bigger and Alt+W smaller (and E/R). The ▶ hover, focus and selected wording was already in Help. Swatches
   already have a name tooltip and an aria-label ("Background Black" and so on): I verified, and changed nothing. The Selected banner keeps the word at 1280x720
   (only " · not on air" is hidden, with a tooltip and the saffron tint). A small "Display changed in More options (it has Reset)" note
   shows in the Display card when the look differs from the default (`d70`). A Queue entry's name is the reference line of its hover card,
   so a cut-off name can be read in full.
8. **B and Enter flake: a real bug, and not only in the prototype.** See below.

**The B and Enter investigation (issue #252 may be the same bug)**

- Reproduced with real key presses (`agent-browser press`), not synthetic events: after a load, `press b`, `Enter`, `ArrowRight` and `ArrowLeft` sometimes did
  nothing, while `x` always reached the handler. A synthetic `dispatchEvent` of the same keys always worked. `document.title` stamped at the first line of the
  handler showed it was not called at all.
- Cause: the handler was a `window` keydown listener added in an effect whose dependency list changes with every state change (`cursor`, `step`, `present`...).
  Another listener for the same keys (the older A to C model is mounted on this page too) updates state first. React flushes that update between the two
  listeners of a real event (the call stack is empty, so microtasks run), the effect cleans up and re-adds D's listener, and the DOM skips a listener
  that was removed before its turn. A synthetic `dispatchEvent` is one big JS call, so no microtask runs between listeners and the bug never shows. That is also why
  it is intermittent: the re-added listener moves to the end of the list, so the order flips after each press.
- Fix (`use-console-keys.ts`): the listener is added once and calls through a ref to the newest handler. With that alone, 3 `b` presses gave Blank, not blank, Blank, and Enter presented, even
  with the second model's keys still on. The A to C model's keys are also switched off while D is shown.
- For #252: **I have not looked at the real app.** If its keyboard handler is a `window` listener re-subscribed from an effect (or there are two listeners), the same mechanism
  can drop a real press while passing any test that uses `dispatchEvent` or `userEvent`. Worth checking for a listener that is in the deps of a `useEffect`, or two listeners
  handling the same key, and testing with real key presses.

**Measured (`measure.sh`), unchanged:** Quran rows 15 / 11 / 12, Hadith 9 / 9 / 9, Duas 14 / 10 / 11, notices-more 5 of 5 / 4 of 5 / 5 of 5. Stage rect 446,92 720x405 /
397,92 609x343 / 334,92 416x234. No column scrolls. Chrome controls: Quran 34, Hadith 33, Duas 35, Notices 35, formatting bar open 42 (43 once there is something
to undo), More open 44 of 46. New state **run active: 36** (Stop replaces Start, plus ⏮ and ⏭), at all three sizes; paused adds Resume (37). Both extra controls exist only while a run is active.

**Verified in the browser:** real presses throughout for keys (`agent-browser press`): Shift+ArrowLeft and Shift+ArrowRight moved the run between entries (and stopped at the ends),
Enter on a selected Queue entry moved the run and the hall, `b` three times toggled Blank, not blank, Blank, Enter presented and unblanked, and Enter twice in the search box selected then presented.
Clicks were real clicks (`agent-browser click`) where focus mattered.

## Round 9 (owner decisions and operator-walker findings on round 8)

Tour shots `d48` to `d61`; `d01`, `d16`, `d26` and `d31` were retaken. Commits are on the branch (`c541820` onwards).

**Owner decisions**

1. **Marks stay instant, with Undo.** Marks and display presets still apply to the hall at once. New `use-marks.ts` keeps a
   history (last 50 changes, any slide). Ctrl or Cmd+Z and an **Undo** button in the Selected card header (next to "Formatting:
   n marks · Clear all") revert the last change, on a live slide too. Not Shift+Z (no redo).
2. **▶ during a run pauses it, it does not end it.** Putting anything else on air during a run (▶ on a row, a notice, Enter on
   another row) keeps the run and the Queue header says **Resume 3/4** (plus Stop). Resume puts the hall back on the place the run was
   (`returnTo`, else the entry's first slide), never entry 1. The On air bar's "Back to" chip is unchanged. A run is "following"
   only while the hall is inside the active entry (`inEntry`), otherwise it is paused. Clicking a Queue entry still selects it
   and marks it as the run's entry; since the hall is elsewhere that also shows Resume.
3. **Next and Previous always step from what is on air** (`live ?? cursor`, pure helper `queue-nav.ts`, 4 new tests). Selecting
   never touches the run. The buttons show the target. With a different slide selected, Next moves the hall to the on-air
   neighbour and the selection follows. Help's first line is now "Selecting a row only previews it. Present, Enter, Next,
   Previous, Start and the ▶ button are what change the hall."
4. **Selection is blue-grey, green only means on air.** `softSelected` = `slate` at 15% tint + 4px bar + 1px edge (`--color-slate`
   `#456a87` light, `#9bb9d3` dark). Used by the selected library row, the active Queue entry, the hover card's Selected chip
   and header, the drop line, the lifted grip and the chosen background swatch. Green stays on the dot, the On air strip and the
   Running chip. Before and after: `d58` (light), `d59` (dark). Contrast (WCAG formula, computed, not eyeballed): light text on the tint
   14.9:1, bar on the surface 5.6:1, bar on the tint 4.6:1. Dark text 10.8:1, bar on the surface 8.2:1, bar on the tint 6.1:1.
   **The fill alone is only 1.2:1 (light) and 1.35:1 (dark) against the surface.** The 3:1 rule is met by the bar and edge, not the tint.

**Walker fixes**

- **Help rewritten** (`help.tsx`): first line, key table (with `1 Orange, 2 Green, 3 Purple, 4 Blue, 0 Clear`, Ctrl or Cmd+Z, Esc
  closes a card, the formatting bar, More display options and Help), then short topics: Library (Hadith rows are English only, ▶
  on hover, focus and the selected row, hover card with PageUp or PageDown), Queue (+ Surah, + Chapter, + Dua or + Set add one
  entry named like "Al-Baqarah (whole surah, 286 verses)", Start, Stop, Alt+arrows on the row or grip, Resume), Next, Previous and Blank, Notices and
  sets (Notices kinds, More, New set), Display (and More display options), Formatting and Undo. The wrong "all 249" wording is gone.
- **Queue entry names identify the item:** hadith entries read "Al-Kafi Ch 1 · Hadith 3 · Abu al-Hassan (a.s.) was…". Whole
  surah, chapter and dua keep their "(whole …)" labels. `d56`.
- **Lifted row cue** (keyboard or drag): slate outline, shadow, white background and a "Lifted: position N of M" badge that follows the
  target. The row is no longer pale. aria-live announcements unchanged. `d53`.
- **Alt+Up and Alt+Down also work when the grip is focused.**
- **Mark colours** chosen for contrast and colour-blind safety (Okabe-Ito-like hues): Orange `#cc5500`, Green `#00855f`, Purple `#a8409b`,
  Blue `#0072b2`. Contrast vs the default English `#f7e19a` / vs the black hall: 3.3 / 4.9, 3.6 / 4.5, 4.2 / 3.9, 4.0 / 4.1, so all
  clear 3:1 on both. On the optional navy box `#0f2a43` they are 3.4, 3.2, 2.7, 2.8. Purple and Blue are under 3:1 there (not fixed).
  Bold and underline remain the non-colour options. `d48`, `d61`.
- **1280x720 Queue:** compact rows, smaller swatches and a single-line label only on screens at most 800px tall (so 1440x900 is
  unchanged). Six entries fit with no scrolling (`d54`). With more, a fade and a "+N more" pill show the rest, and Start or
  Resume and Stop stay in the header (`d55`).
- **Small labels:** "+ Set" when a set is selected. Layout options are "Lower third / Full / Keyable / Alert", with tooltips for Keyable
  (chroma green behind the box) and Alert (taller red-bordered box; also on the Notices type). The On air strip no longer
  truncates short titles (the Back chip fits beside a "Al-Baqarah · 2:250" title at 1440). The closed "Prototype D" pill is a small,
  neutral, faded chip.

**Measured (`measure.sh`), unchanged from round 8:** Quran rows fully visible 15 / 11 / 12, Hadith 9 / 9 / 9, Duas 14 / 10 / 11 (1440x900,
1280x720, 1024x768), notices-more 5 of 5 / 4 of 5 / 5 of 5. Stage rect 446,92 720x405 / 397,92 609x343 / 334,92 416x234. Chrome
controls Quran 34, Hadith 33, Duas 35, Notices 35, formatting bar open 42, More display open 44 of 46 at 1440. No column scrolls. The
chrome count stays at 34. The paused state adds one control (Resume) next to Stop, only while a run is paused. Undo adds one only once
a change has been made.

**Verified in the browser** (agent-browser, dev server): Start, Next, then ▶ on a row showed Resume 2/4, and Resume returned the hall to entry 2;
selecting 2:260 while 2:256 was on air, Next put 2:257 on air and the selection followed; Previous while paused stepped from the live slide;
six entries at 1280x720 fit (list scrollHeight equals clientHeight), nine showed "+3 more"; the lifted row outline and badge in `d53`;
Ctrl+Z and the Undo button both removed a mark on the slide that was on air (the "✓ marked" badge disappeared);
Alt+Down with the grip focused moved an entry down one place and kept focus on its grip; the mark colours are in `d48`, the Undo button in `d49`.

## Round 8 (owner feedback on round 7)

"Keep a thin divider between each row in the left library list." DONE.

- A 1px hairline (`border-line` at 70%, the existing line token, so it follows the light and dark themes) is the bottom border of the
  row's `li`. The `li` is `h-11` (border-box), so the row is still exactly 44px **with** the divider (the button inside is
  43px). It applies everywhere `Row` is used: Quran, Hadith, Duas, sets, search results and saved notices.
- The divider is transparent under the selected row and keyboard-highlighted row, and under the row directly above them
  (`data-active` on the row, and `:has(+ [data-active=true])` on its neighbour), so the soft tint, the green bar and the
  keyboard ring are not crossed by a line. Hover keeps the divider (the hover tint sits inside the row). Close-up: `d47`.
- Re-measured with `measure.sh`, **unchanged from round 7**: rows fully visible at 1440x900 / 1280x720 / 1024x768 are Quran
  15 / 11 / 12, Hadith 9 of 9, Duas 14 / 10 / 11. Stage rect, the control count (Quran 34) and "no column scrolls" are
  also unchanged. Not verified: the divider in the dark theme was looked at in `d26`, not contrast-measured.
- Nothing else changed.

## Round 7 (owner feedback on round 6)

"Now that the hover card shows the full text, make the library rows fixed-height: one line of Arabic and one of English."
Supersedes the round 5 stacked rows with 2 or 3 lines, and the 1-vs-2 Arabic lines window-height rule (removed).

| Ask               | Status | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fixed-height rows | DONE   | Every library row is exactly 44px (`h-11`) at every window size and in every state (selected, focused, keyboard highlight, on air, in a range). One line of Arabic (`dir="rtl"`, 14px, line-height 1.5) over one line of English (13px). Both `truncate`: the ellipsis is at the end of the line, which for Arabic is its **left** end, so the start of the verse stays on screen. The clamps and the `group-focus-within` expansion are gone. Reference on the left (44px column), `+` and ▶ on the right, 28px with an 8px gap, vertically centred in the 44px row (hit targets unchanged). The on-air dot sits beside them. Applies to Quran, Duas, sets and search results. |
| Hadith rows       | DONE   | No left column: the first line is "Ch 1 · H3" (12px, muted), the second is the English matn. I chose this over a chapter title because all nine hadith share one chapter, and it gives the matn a 316px column instead of 264px.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Sets and notices  | DONE   | English-only rows (set slides, instruction lines, saved notices) are one centred line in the same 44px row.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Rows fully visible** (same measure.sh, same counting rule; the row height no longer depends on the text):

| State                  | 1440x900 | 1280x720 | 1024x768 |
| ---------------------- | -------- | -------- | -------- |
| Quran                  | 15       | 11       | 12       |
| Quran, 2:255 selected  | 15       | 11       | 12       |
| Hadith                 | 9 of 9   | 9 of 9   | 9 of 9   |
| Duas (Kumayl, Ashura)  | 14       | 10       | 11       |
| Notices with More open | 5 of 5   | 4 of 5   | 5 of 5   |

(Round 6: Quran 9/9/9, Duas 11/8/8. The owner's hoped range of 12 to 16 is met at 1440x900 and 1024x768 and is 11 on Quran and 10
on Duas at 1280x720, where the list is 509px tall; the Duas list has a picker and a New set line above it.) Unchanged: **chrome controls** (Quran 34, Hadith 33,
Duas 35, Notices 35, formatting bar open 42, More open 44 of 46), **stage rect** in every state (446,92 720x405 / 397,92 609x343 /
334,92 416x234), and **no column scrolls** in any state at any size (only the list inside the library does).

What I checked by eye on the screenshots (d01, d24, d19, d44 to d46, d32 to d39): the soft tint and green bar fill the whole
44px row; the on-air dot, ▶ and `+` sit side by side on the selected row without overlap; the keyboard-highlight ring (d46) fits
inside the row; diacritics on the 14px Arabic are not clipped (zoomed 3x on Duas d44); the hover card opens from a tight row and
lands in the same band as before (d32 to d39).

**Cramped, honestly:** the text column is 264px at 1440 and 215px at 1280 (measured) (after the 44px reference and the 76px reserved for
the buttons), so English shows roughly 35 characters at 1440 and 28 at 1280 before the ellipsis (counted on the screenshots). Most verses are cut; reading them is the hover card's job now. I did not shrink the text to compensate (Arabic stays 14px).
If more visible text matters, the options are: hide the reference column on Quran (the verse number is in the tooltip card), or show
the `+`/▶ only on hover and focus (frees 76px, but `+` is no longer always visible).

## Round 6 (owner feedback on the round 5 hover preview)

"The hover card can be scrollable and have the text be much smaller." Supersedes the round 5 "Hover preview" section
below (its text sizes, the size stepping, the "Full text in the Selected card" line and `pointer-events: none`), and the
round 5 tint on the Next card.

| #   | Ask                            | Status | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Compact, scrollable hover card | DONE   | One size: Arabic 20px (line-height 1.7), English 13px (1.45), reference 12px, chips and second line 11px, padding 10px, 400px wide. Height is capped at 42% of the window (378px at 900, 302px at 720) and then at the room in the placement band (below). The header (reference and chips) is outside the scroll area, so it stays at the top. The body scrolls (`overflow-y: auto`, `overscroll-contain`). The native scrollbar is hidden, because on a Mac it is an overlay that only shows while scrolling; the card draws its own thin always-visible track and thumb, plus a "Scroll for more ↓" cue on a bottom fade while there is more below. The size stepping and the "Continues. Full text in the Selected card." line are removed: nothing is cut. Checked: 2:255, 2:282 and all nine hadith scroll to their last line (only H4 needs to at 1280x720). |
| 1   | Hover bridge                   | DONE   | The card is now `pointer-events: auto`. It stays open while the pointer is over the row or the card, with a 150ms grace when moving between them (`hold` and `release` in `text-preview-store.ts`); leaving both closes it. Wheel and trackpad scroll work inside it (real `mouse wheel` in agent-browser); touch is untried. Page scroll, wheel, a pointer press or a drag start anywhere **outside** the card closes it; inside it they do not. Clicking the card does nothing: it is not in the row's React tree, so no click reaches a row. It never overlaps its own row (`placePreview` rejects that).                                                                                                                                                                                                                                                        |
| 1   | Keyboard and ARIA              | DONE   | Opens on `:focus-visible`, Esc closes. While it is open PageUp and PageDown scroll it by 90% of its height and do not scroll the list (ignored while typing in an input); Help says so. **I kept `role="tooltip"` with `aria-describedby` on the source row**: the card is informational, is not in the tab order and has no controls, so it is not interactive content in the ARIA sense; scrolling is a pointer convenience and PageUp or PageDown from the row is the keyboard way. A `dialog` would ask for focus handling we do not want.                                                                                                                                                                                                                                                                                                                      |
| 1   | Placement                      | DONE   | The card prefers the band **under the transport row** (over the Selected card region) and never the stage, the On air strip, the transport cards (Previous, Blank, On air, Next) or the library column. `placePreview` now also chooses the height: it tries the natural (capped) height, then shorter ones down to 150px, and scores each candidate by what it covers (stage, strip and transport weight 1, library 2) plus a small price per pixel of height given up. So it shrinks to fit the band rather than cover the stage. From the right column it opens leftwards, and from the Next card it opens below it. It flips and clamps to the viewport and makes no layout change.                                                                                                                                                                             |
| 2   | Next card plain                | DONE   | A bordered card like Previous (`border border-line bg-surface`). The soft tint is only for the selected row and the active Queue entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 3   | Tests, Help, inventory         | DONE   | `text-preview-place.test.ts` is rewritten for the height logic (shrinks to the band, keeps full height when there is room, Queue entry opens leftwards, Next opens below, tiny viewport, viewport bounds). Help and the inventory row describe the scrollable card and PageUp and PageDown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**What the card covers (measured, real hover, stage covered is 0% in all four):**

| Viewport | Row   | Card box x,y wxh | Stage | Transport cards | On air strip | Library | Selected card |
| -------- | ----- | ---------------- | ----- | --------------- | ------------ | ------- | ------------- |
| 1440x900 | 2:255 | 433,564 400x328  | 0%    | 0%              | 0%           | 0%      | 54%           |
| 1440x900 | 2:282 | 433,564 400x328  | 0%    | 0%              | 0%           | 0%      | 54%           |
| 1280x720 | 2:255 | 384,500 400x212  | 0%    | 0%              | 0%           | 0%      | 64%           |
| 1280x720 | 2:282 | 384,500 400x212  | 0%    | 0%              | 0%           | 0%      | 64%           |

It covers the Selected card, as asked for (the lower middle). At 1280x720 the band under the transport row is only about 212px
tall, so the card is shorter than the 302px cap and scrolls more. Coverage is the same for 2:255 and 2:282 because the content
is taller than the band either way. Unchanged from round 5 (re-measured, same counting rule): **chrome controls 34 on Quran**
(33 Hadith, 35 Duas, 42 with the formatting bar open, 44 with More open), **rows visible 9 / 9 / 9 on Quran**, Duas 11 / 8 / 8, and the
**stage rect** 446,92 720x405, 397,92 609x343, 334,92 416x234 in every state. The card makes no layout change (it is
`position: fixed`); the Selected card's text stays readable under it only by moving the pointer away.

Screenshots: d32 to d35 (2:255 and 2:282 at 1440x900, top and end), d36 to d39 (the same at 1280x720), d40 hadith row, d41 Queue
entry, d42 Next card hover, d43 the plain Next card. Clip: `d60-hover-card-clip-1280x720.mp4` (hover 2:255, move onto the
card, wheel to the end, move away, it closes). Before/after of the selected style is d50 against d01.

## Round 5 (owner feedback on round 4)

Supersedes these round 4 items: rows side by side (now stacked), the popover "just above the words" (now in the card header
row), the black selected row (now a soft tint), the Queue "Running 1 of 4" chip (now "Running 1/4"), the Undo toast at the
column bottom (now inline at the removed row).

| #   | Ask                                   | Status  | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Stacked library rows                  | PARTIAL | Arabic on top (right to left, right aligned), English below (left aligned), both at the full width of the text column (`row.tsx`). The reference stays on the left: a line above it would cost a line per row and a row per screen, the left label costs 44px. `+` and ▶ stay on the right, 28px, 8px apart. Arabic and English are each up to 2 lines at rest and 3 on the selected, focused or keyboard row; the tooltip is replaced by the hover preview below. Hadith rows have no Arabic (Ch 1 · H3 plus the matn). **PARTIAL because of the 8-row floor: on windows under 820px tall the Arabic is 1 line at rest and the selected row shows 2 Arabic lines, not 3.** At 900px tall it is the full 2 and 3. |
| 2   | Formatting bar never covers text      | DONE    | The bar is no longer positioned over the text. It lives in the Selected card's header row, which is now a fixed 36px (was about 28px): the reference on the left, the bar (B U I, four colours, Clear) in place of the "Formatting: n marks · Clear all" summary while words are selected, and `+` on the right. Nothing shifts when it opens, it is inside the card width, and it cannot cover the selected words or other text. Tab, Esc, the aria-labels and Italic disabled for Arabic are unchanged. The card lost about 8px of text height.                                                                                                                                                                 |
| 3   | More display options header           | DONE    | "← Back" is one line (`whitespace-nowrap`, `h-8`, `leading-none`) and the title is "More display options" on one line (no truncation at 1280 and 1440; measured `scrollWidth` = `clientWidth` = 132px).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 4   | Queue header on one line, inline Undo | DONE    | "Queue · 4", then "Running 1/4" (aria-label says "Running 1 of 4"), then Stop or Start, on one line at 1440 and 1280 (the column is 250px). The Undo is a dashed row ("Removed … Undo") in the list at the index the entry had, or at the end if it was last; with an empty queue it appears under the "Empty" note.                                                                                                                                                                                                                                                                                                                                                                                              |
| 5   | Wider library column at 1440px and up | PARTIAL | From 1440px the right column is `minmax(250px, 0.5fr)` (was `0.62fr`). The library is **422px at 1440** (was 415), 555 at 1600 (was 514), 768 at 1920 (was 711). **At exactly 1440 the gain is only 7px**: the stage is 720px (unchanged) and the right column cannot go under 250px without breaking the one-line Queue header. The stage size is identical at every viewport; its x moved 7px right at 1440 (439 to 446) because the library grew.                                                                                                                                                                                                                                                              |
| 6   | Soft selected style                   | DONE    | See the colours below. Selected row, active Queue entry and the Next card share one class (`softSelected` in `ui.tsx`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 7   | Hover preview of the full text        | DONE    | One shared provider (`text-preview.tsx`, store in `text-preview-store.ts`, pure placement in `text-preview-place.ts`, content in `text-preview-content.ts`). Used on library rows (browse and search), Queue entries, Previous, Next and the On air and Selected bars. Details below.                                                                                                                                                                                                                                                                                                                                                                                                                             |

### Selected colours (light theme, measured with the WCAG formula)

Selected = `bg-green/15 text-ink` with a 4px inset green bar on the left and a 1px green edge (`ring-green/70`):
tint `#dee4df` (green `#215846` at 15% over surface `#fffdfa`), text ink `#101418`, bar and edge green `#215846`.

| Pair                                | Ratio  | Need |
| ----------------------------------- | ------ | ---- |
| Text (ink) on the tint              | 14.3:1 | 4.5  |
| 70% label text on the tint          | 6.1:1  | 4.5  |
| Green bar against the white surface | 8.1:1  | 3    |
| Tint against the white surface      | 1.27:1 | 3    |

**The fill alone does not reach 3:1 against the background (1.27:1); the bar and the edge do (8.1:1).** The row is the
tint plus the bar plus the edge, which is what meets the row-against-background request. Dark theme: tint `#2a362d`, text
11.0:1, bar 7.7:1. On air is a separate solid green dot (row, Queue entry), so "selected" and "on air" differ. (Round 5 also put it on the Next card; round 6 removed that.) Before/after:
`d50` (round 4, black) against `d01` (round 5).

### Hover preview (round 5; see Round 6 above for what replaced its sizes, size stepping and truncation line)

Opens after 350ms of mouse hover, or at once on keyboard focus (focus-visible only). Shows the reference, a second line
(surah, or "From <dua>, Line n of m"), chips (On air, Selected, In queue #n), the full Arabic (28px, right to left) and
the full English (15px). It steps the text down to 22/14 and then 18/13px, and if it still does not fit it ends with
"Continues. Full text in the Selected card." (no silent cut; checked with 2:282 at 1280x720). Closes on mouse leave, blur, Esc,
scroll, wheel, any pointer press, drag start. Only one at a time. `pointer-events: none`, `position: fixed`, `role="tooltip"`,
`aria-describedby` set on the open anchor. It replaces the native `title` on text items; `+`, ▶ and other icon buttons keep
their plain tooltips. Queue range entries show the first slide and "+ n more slides in this entry". Hadith show the English
matn only (the Arabic we hold is the whole chain, not the matn). There is **no transliteration: the data has none**.

Placement (`placePreview`, unit tested): candidates beside the hovered item (right, left, below, above), clamped into the
viewport, none may cover the item; it then picks the one that covers least of the stage and the On air strip (weight 1) and
of the library column (weight 2). Measured landings (row 2:255, 2:258, 2:282), preview box x,y wxh and the part of the
stage it covers:

| Viewport | Row   | Preview box     | Stage covered | On air strip | Library |
| -------- | ----- | --------------- | ------------- | ------------ | ------- |
| 1440x900 | 2:255 | 433,323 460x569 | 27%           | 0%           | 0%      |
| 1440x900 | 2:258 | 433,367 460x525 | 20%           | 0%           | 0%      |
| 1440x900 | 2:282 | 433,262 460x630 | 36%           | 0%           | 0%      |
| 1280x720 | 2:255 | 384,255 460x457 | 38%           | 0%           | 0%      |
| 1280x720 | 2:258 | 384,333 460x379 | 22%           | 0%           | 0%      |
| 1280x720 | 2:282 | 384,208 460x504 | 49%           | 0%           | 0%      |

It lands to the right of the library column, clear of the On air strip and of the library, but **it does overlap the
stage preview for tall verses (20% to 49%)**: the area under the stage is too short for a 2:255-sized note, so it covers
the lower part of the stage and the Selected card. Screenshots: d32, d37, d38. From the Queue column (d34) and the Next
card (d35) it opens to the left, over part of the stage. No layout shift: the stage, status strip, Selected card, library
list, right column and document height were compared before and while a preview was open at both sizes, identical.

## Round 4 (owner feedback on round 3)

Defaults used for the round 3 questions the owner had not answered: (a) the "Part 1 of N" split is dropped, and a long text
shows the existing warning ("Too small to read", with **Full**, **Arabic only**, **English only**; the real app has a 12px
floor and no pagination); (b) the Selected card keeps its height and the stage is taller again (below); (c) hadith rows stay
`Ch 1 · H3` plus the English matn, with no Arabic chain.

| #   | Ask                                 | Status  | What is built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Verse rows show the whole verse     | PARTIAL | Rows wrap: English and Arabic side by side, 2 lines at rest (3 lines when the window is 820px or taller). The selected, focused or keyboard-highlighted row shows up to 3 lines, and every row's tooltip has the full English and Arabic. **A typical verse does not fit in 2 or 3 lines of a 380px column while keeping 8 rows**, so long verses still end in an ellipsis; the tooltip and the selected row (plus the Selected card) give the rest. Fully visible rows: 9 at 1440x900, 1280x720 and 1024x768 for Quran, also with 2:255 (a long verse) selected. The library column is wider (`1fr` against `0.62fr` for the right column); the stage is not smaller.                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2   | ▶ Present now on each row           | DONE    | ▶ sits next to `+`, 8px apart, both 28px. `aria-label="Present 2:10 now"`, tooltip "Present now". It is quiet until the row is hovered, focused or selected (always visible on the selected row), and always tabbable. On every Quran, hadith, dua and set row, in browse and in search results. It calls `model.presentAt`, which is the one Present path now (the Present button and Enter use the same guard: an unsaved set is refused, and the button is disabled with "Save the set first"). Presenting clears Blank like Present does. Clicking the row body only selects (checked: the hall did not change). Notices have no rows (their text box already has Present now), so none was added. Help and the inventory list it.                                                                                                                                                                                                                                                                                                                                    |
| 3   | Formatting from a selection popover | DONE    | The Highlight workspace and the Highlight button are removed. Select words in the Selected card (mouse drag, or focus the text and use Shift+arrows) and a small bar opens just above the words (below if there is no room above; it follows scroll and resize, never covers the selection, is `position: fixed`, so nothing shifts). One row: **B U I**, **Gold Green Red Blue** swatches, **Clear**. Each has an aria-label, a tooltip and `aria-pressed`; buttons are 28px with 6px gaps. Ctrl/Cmd+B, U and I toggle on the selection, 1 to 4 colour it, 0 clears. Tab from the text reaches the bar and Esc closes it (focus returns to the text); clicking elsewhere dismisses it. Marks are display-only ranges by word index over the immutable library text and apply live if the slide is on air (checked in the mock output). **Italic is disabled for Arabic** with the tooltip "Not used for Arabic". The card header shows "Formatting: n marks · Clear all". The card is still 160px tall at 1280x720, with Arabic and English each scrolling on their own. |
| 4   | Defaults for round 3 questions      | DONE    | See above.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 5   | Control count                       | DONE    | See "Why 34 became 37" below. 34 now.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Also changed to pay for the card height without shrinking the stage: the shortcut strip moved from the bottom into the top bar from 1280px wide (the columns get its 28px; below 1280px it stays at the bottom), the status row is 32px, the warning slot is 32px, and the stage width formula is `min(720px, 100vw - 38rem, (100dvh - 23.6rem) * 16/9)`.

**Stage: 609x343 at 1280x720** (round 2: 630x354, round 3: 509x286). It is not quite back to 630: getting the card to 160px costs 21px of stage width. At 1440x900 it is 720x405 and at 1024x768 416x234. The rect is identical across every state measured at each size.

Why 34 became 37 in round 3: the background control was merged and gained three built-in images, so the Display block went from 4 swatch buttons to 7 (+3). Round 4 removes the Highlight button on the card (-1) and turns the two px selects into read-only readouts between − and + (-2), which gives 34 again. Row play buttons are not counted (rows are excluded by the counting rule). With the formatting popover open the count is 42 (the popover's eight controls).

## Round 3 (owner decisions and walker findings)

Superseded in round 4: the Highlight workspace (now a popover), the "Part 1 of N" split (dropped), the stage size, and "one line per row" (rows now wrap).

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

## Measured budget (agent-browser, `measure.sh`, round 7 code)

Counting rule (unchanged): "chrome controls" are visible buttons, inputs, selects and textareas that are not inside a library row or a
queue row (each library row is three controls: the row, ▶ and `+`). Single monitor, Al-Baqarah at 2:1 unless stated. No column scrolled in any
state at any size.

| State                     | Chrome controls                                                       | Rows fully visible 1440x900 / 1280x720 / 1024x768 |
| ------------------------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| Quran (Al-Baqarah, 2:1)   | 34                                                                    | 9 / 9 / 9                                         |
| Quran, 2:255 selected     | 34                                                                    | 8 / 8 / 8 (worst case, selected row at the top)   |
| Hadith                    | 33                                                                    | 9 of 9                                            |
| Duas (Kumayl)             | 35                                                                    | 11 / 8 / 8                                        |
| Duas (Ashura)             | 35                                                                    | 11 / 8 / 8                                        |
| Notices                   | 35                                                                    | n/a                                               |
| Notices with More open    | 44                                                                    | 5 / 4 of 5 / 5 of 5                               |
| Quran with a queue of 4   | 34                                                                    | 9 / 9 / 9                                         |
| Formatting bar open       | 42 (same as round 4)                                                  | 9 / 9 / 9                                         |
| More display options open | 44 at 1440, 39 at 1280, 42 at 1024 (46 in all, the rest scroll below) | 9 / 9 / 9                                         |

Rows are a fixed 44px since round 7, so selecting 2:255 no longer changes the count. The 1280x720 row count for Duas is 10 and for Quran 11.

Stage rectangle (x,y wxh). The size is identical in every state at each size and equals round 4. **The x at 1440x900 moved
from 439 to 446** because the library column grew 7px (row 5 above).

| Viewport | Stage rect     | Round 4        |
| -------- | -------------- | -------------- |
| 1440x900 | 446,92 720x405 | 439,92 720x405 |
| 1280x720 | 397,92 609x343 | 397,92 609x343 |
| 1024x768 | 334,92 416x234 | 334,92 416x234 |

Library column widths (grid track): 1440: 422 (was 415), 1600: 555 (was 514), 1920: 768 (was 711); 1280: 373 and 1024: 310 (unchanged, the change starts at 1440).

## Feature inventory (`?view=inventory`)

94 rows: 41 Live, 14 In context, 28 Setup, 11 Cut candidate; 66 built, 10 mock, 5 not built, 13 dropped. Round 5 rows changed or added: stacked rows and the soft selection, the hover preview (one new row), the formatting bar now in the card header, Undo inline. Each row has a decision
dropdown saved in the browser and **Copy decisions**. Controls that do not fit a tier or are not built: Follow room
options, picture-in-picture (not found on shipped main), Notice language and layout, set type and details.

## What is NOT verified

Round 11: see the list at the end of the Round 11 section.

Round 10:

- The real app was not inspected for the same key-listener problem (see the investigation above). That part is a hypothesis.
- Mouse-drag of a Queue row and the lifted badge with a mouse, still not driven.
- The dark theme with green and blue-grey together (`d68` is light only).
- More display options open during a run: fixed in round 11 (224px Queue, three entries while running).
- A screen reader. The on-air Queue entry says "On air." through a visually hidden prefix, the dot was removed from Queue entries to keep names on one line.

Round 9:

- Keyboard lift and drop was shown in a screenshot (`d53`), but a mouse drag of a row (which uses the same badge) was not driven in the browser.
- The dark theme Queue, the Resume chip and the lifted row were only checked in light. Help and the slate tint were checked in both only for the selected row (`d59`).
- Purple and Blue marks are under 3:1 on the optional navy box colour, and the colour-blind safety comes from the hue choice, not from a simulator run.
- A screen reader was not used. The Resume button has an aria-label, the scroll cue is `aria-hidden` (the list is scrollable and focusable by its rows).
- The 800px-tall compact Queue rows apply by window height, so a 1440x800 window gets them too. I only looked at 1280x720.
- Clicking a Queue entry marks it as the run's entry, so with the hall elsewhere the header shows Resume. I judged that acceptable, but it is a judgement call.

Round 7:

- At 1280x720 English shows about 28 characters a row; I read that from screenshots, I did not test reading it on a hall display or with an operator.
- A search row's Arabic match is often cut (the match highlight is English only and only shows when it is in the visible part of the line).
- The fixed height was checked in the browser for Quran, Hadith, Duas and search rows; set slides and saved notices were seen (d09, d05) but not measured row by row.

Round 6:

- The wheel scrolling was done with agent-browser's `mouse wheel` at the pointer; a real trackpad (momentum, overlay scrollbar) and touch were not tried.
- The 150ms grace was seen to keep the card open when moving onto it and to close it after leaving (checked at about 0.5s), not timed.
- PageUp and PageDown were checked with synthetic key events (PageDown moved the card 146px and not the list, PageUp returned it; Esc closed it), not a real keyboard, and the keyboard-focus open was not driven with a real Tab. A fast diagonal move from a row to the card across the 8px gap relies on the grace period.
- The card covers 54% to 64% of the Selected card by design; at 1280x720 it is 212px tall, so long verses need several scrolls.
- The clip is from Chromium headless with the cursor drawn by the tool.

Round 5:

- **Hover timing and placement were driven with agent-browser's `hover` (a real mouse move) and Esc as a synthetic event;** the 350ms
  delay was seen (nothing at 150ms, open at about 1s) but not timed precisely. Keyboard-focus opening (`:focus-visible`) is implemented
  and was not exercised with a real Tab in the browser. The search rows' keyboard highlight (arrow keys in the search box) does not open a
  preview because focus stays in the input.
- Scroll, wheel, drag-start and click closing are wired as window listeners and were not each tested in the browser; Esc was.
- The preview on a dragged Queue entry is suppressed after `dragstart`; a real drag was not done (same as round 3).
- Dark theme for the soft selection and the preview: contrast is computed (11.0:1 text, 7.7:1 bar), looked at in round 4's dark shot only, not re-captured.
- The 8-row worst case depends on scroll alignment (8 at the top, 7 mid-list).
- No screen reader was used; `role="tooltip"` and `aria-describedby` are set and checked in the DOM only.
- The popover placement is not verified on a phone width or with a browser zoom other than 100%.

Earlier rounds:

- No operator walkthrough by me (the parent runs it).
- Word selection by dragging was done as a programmatic Range plus a `mouseup` event, not a real pointer drag. Keyboard
  selection was done with Shift+ArrowRight sent as a synthetic event. Ctrl/Cmd+B, U and I were sent as synthetic events
  (agent-browser drops modifiers). Tab, Esc and click-away were driven with real key presses and clicks. Touch is untried
  (no selection popover on touch devices).
- The popover flipping below the selection when there is no room above, and following a scrolled card, is implemented but
  I did not exercise it in the browser (at 1280x720 there is always room above the card's text).
- A very long verse in the library still ends in an ellipsis; only the tooltip and the Selected card show the end.
- Only 1 real pointer drag on the Queue was done in round 3 and nothing changed there.
- The first arrow key press right after a page load or a click appeared to do nothing under agent-browser's `press`
  (a synthetic key event steps every time). I believe that is the tool, not the app, but I could not prove it.
- The output is the mock; formatting is drawn on the mock only. Only Chromium. Dark theme looked at, not audited.
- The preview deploy is checked by status code and a fetched page, not driven.

## Open decisions for the owner

1. Verse rows: is "2 lines at rest, 3 on the selected row, full text in the tooltip" enough, or should rows be taller and
   show fewer than 8 rows? (A taller row costs a visible row each time.)
2. Stage 609 wide at 1280x720 (not 630) to keep the 160px card. Which matters more?
3. Formatting applies live when the slide is on air (chosen); the alternative is an explicit Show step.
4. A range is one Queue entry (chosen).
5. The px select was replaced by a read-only readout (− / + and Alt+Q/W/E/R remain).
6. Per-control cuts from the inventory, Follow room placement, Recitations folded into Duas.

7. Round 5: the library gets only 7px at exactly 1440 wide. More needs a smaller right column (the Queue header needs 250px) or a smaller stage.
8. Round 5: on short windows (under 820px) the Arabic shows 1 line at rest to keep 8 rows. Say if 2 lines matter more than the 8-row floor.
9. Round 6: the card covers the Selected card (54% to 64%) so the operator cannot read the selection while it is open. If that matters, move it over the library instead of the lower middle.

## What still looks heavy (honest list)

- Rows are still dense: the text column is about 270px after the reference (44px) and the + and ▶ reserve (76px), so a long verse still ends in an ellipsis; only the hover preview and the Selected card show it all.
- The Selected card at 1280x720 is 160px: fine for most verses, scrolling for long ones.
- Display is about 15 controls before More, 7 of them background swatches.
- More display options has 40+ controls in a 300px column; it scrolls inside itself.
- The shortcut hints sit in the top bar only from 1280px wide.

## Files

`d/` (the prototype): `variant-d.tsx` (shell, top bar, help), `library.tsx` and `dua-picker.tsx`, `row.tsx`, `centre.tsx`
(status, stage, actions, warning), `selected-card.tsx`, `format-popover.tsx` (the header-row bar), `text-preview*.ts(x)` (hover preview), `use-word-selection.ts` (formatting), `use-panel.ts`, `marks.ts` and `marked-text.tsx`, `output.tsx`,
`right-column.tsx`, `display-panel.tsx` (Display and More options), `more-display.tsx`, `queue-panel.tsx`,
`notices-tab.tsx`, `set-editor.tsx`, `model.ts` and `look.ts`, `corpus.ts` (+ tests), `inventory*`, `budget*`.
`build-fixtures.ts` regenerates the corpus chunk. `measure.sh <port>` prints the budget JSON for every state at 1440x900,
1280x720 and 1024x768. `tour.sh <port> <out-dir>` takes the d-series tour (d01 to d47; d50 is the round 4 black selected row, copied from `25560d3`, and d60 is the hover clip, both kept by hand).

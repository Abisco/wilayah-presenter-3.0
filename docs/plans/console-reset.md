# Console reset: make the shipped console match what we approved

Status: plan, not started. Date: 2026-12-23. Follows `console-redesign.md`, which shipped
its behaviour but not its simplicity.

## Why this exists

The redesign (#226 to #237) built the right state model but poured the old control set
into the new frame. Measured on `main` at 1440x900 against prototype variant C
(`prototype/200-console-layout-v6`) and v2:

|                                      | Prototype C                                               | Shipped                                                                                                                                                      |
| ------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Right column height                  | one screen                                                | about 3,600px (4.4 screens)                                                                                                                                  |
| Display controls                     | layout, 4 swatches, Arabic and English size, 2 checkboxes | about 40 controls: visual style, 4 background tiles, background image, 4 colour fields, opacity, 13 layout buttons, 3 language groups, prepared text, resets |
| Text size (the most-used v2 control) | top of the column                                         | last item, 3,384px down                                                                                                                                      |
| Queue panel                          | a list and "+ Add current"                                | header text, "Arrows follow", Start, 4-line empty state                                                                                                      |
| Library tabs                         | 4 on one row                                              | 5, wrapped onto 2 rows                                                                                                                                       |
| List rows                            | one truncated line, 8 or more visible                     | full Arabic and translation, 5 hadith visible                                                                                                                |
| Add to the Queue                     | one button                                                | only from search results, an unlabelled "+" icon; no add on any browse list                                                                                  |
| Visible controls on first screen     | not counted                                               | 64 buttons and 13 inputs                                                                                                                                     |

Why it slipped through:

1. `console-redesign.md` fixed the rules (selection previews, live pointer, stage never
   moves) and said Display and the rest "stay as they are". It never set a look or a size
   budget, and "Display stays the existing panel" was never put to the owner.
2. Acceptance criteria were parity, geometry and keyboard behaviour. None said "looks and
   feels like C".
3. Reviews and flow tests checked correctness. Nobody used the console like an operator or
   compared it with the prototype.
4. The prototype's content was curated (10 surahs, 8 hadith, invented notices), so it never
   showed what real content does to row height.
5. UI slices merged without the owner seeing a screenshot.

## Baseline walkthrough (main at 4e4735d, 2026-12-23)

First run of `operator-walker` against the shipped console: 5 of 12 tasks done, 5 done with trouble,
2 blocked. The right column is 3,767px (1440x900) and 3,996px (1280x720). Findings, most severe first:

HIGH

- The Queue cannot be reordered, and Library rows cannot be added to it (the "+" exists on search
  results only). A wrong order means removing rows and re-adding.
- Recitation sets cannot be presented or queued unless saved, and saving needs cloud (#182). The
  error says "the output window cannot load it yet", not "sign in or save first".
- After presenting a notice the arrows silently move from Queue to Library, so queue position is
  lost. Previous, Next, Present and Blank change the hall without a warning when something else is
  selected or when the output is blank.

MEDIUM

- Text size, language toggles, layout and background sit 2,000 to 3,400px down the right column.
- Prepared text edits go live on `/output` as you type, with no show step. Open decision #188; this
  is the "religious text changes silently" risk and needs the owner's call.
- Search text persists across tabs and hides the Notices editor behind "No results".
- Three dark background tiles read as the same; the "Background color" checkbox disagrees with the
  active selection.
- The set editor ignores the Title box and only parses after loading a sample; the format is
  learned from the sample. The "Library and search" help is one long paragraph.

LOW

- "Reset layer" is how you undo a text edit. A notice stays in the editor after Add to Queue (a
  second click duplicates it). Long header titles push the icons. Dua Kumayl is online-only.

These become acceptance items for the diet slices and for prototype A and B. Walker also noted that
Previous and Next labels truncate at 1280x720 and the Start bar can sit below the fold.

## What stays

The behaviour is right and is not part of this plan: the live pointer and Blank, scoped
async search, the Queue model, the #182 refusal, draft protection, the tab registry and
the fixed stage. This plan changes presentation, defaults and process.

## Product values (the contract)

1. **Faster and calmer than v2** (wilayahpresenter.com), for an experienced volunteer in a
   dim hall, one hand on the keyboard.
2. **One screen.** At 1440x900 and 1280x720 the console fits with no scrolling in any
   column in its default state.
3. **Three tiers of control.** Power comes from depth, not from surface area:
   - **Live** (always visible): tabs, search or jump, the list, Present, Blank, Previous
     and Next, Queue add, start and remove, layout (Lower third or Full), background
     swatches, Arabic and English size, language toggles.
   - **In context** (appears when it applies): editing the selected slide, the Notices
     editor, the set editor, Queue reorder, size warnings.
   - **Setup** (one closed place, set once per event): visual style, text colours, box
     opacity, background image, picture-in-picture layouts, line spacing, font style,
     resets.
4. **Selecting previews; only Present, Enter, Next, Previous or Start change the hall.**
5. **The live output is sacred.** The stage never moves, nothing is silently clipped,
   nothing AI-generated goes live.
6. **Keyboard first**, with the v2 keys kept.
7. **A feature must be findable.** Every task in the walkthrough list below can be done by
   someone who has never seen the code, using only the screen and the help menu.
8. **No parity guilt.** Nobody uses this yet. A control stays on the main surface only if a
   walkthrough task needs it there. The default for every other control is the Setup tier
   or cut, and the owner decides.

### How later features stay simple

- Every new feature declares its tier and what it costs against the budgets below. A Live
  tier addition must remove or demote something.
- New content types add a tab through the registry, but the tab strip stays on one row:
  past four or five, tabs overflow into a "More" menu rather than wrapping.
- Power features get a modifier shortcut or a command palette (`Ctrl/Cmd+K`, "find
  anything, run anything"), not a button.
- Saved playlists and saved announcements are Queue-header menus, not tabs.
- Descriptions and helper paragraphs live in the help menu or a tooltip, not in panel
  headers or empty states.

## Budgets (measured, not judged)

Measured by a script on every UI PR, at 1440x900 and 1280x720, default state:

- No column scrolls: `scrollHeight <= clientHeight` for Library, Stage and right column.
- Library tab strip is one row, all tabs fully inside the strip.
- At least 8 list rows visible in the Library in Quran, Duas and Hadith tabs.
- Text size controls are in the first screen of the right column.
- Visible interactive controls on first screen at or below the count measured on the
  approved prototype (Phase A records it, with one fixed counting rule: visible, enabled, in the viewport, buttons plus inputs).
- Adding to the Queue takes one visible, labelled control from any list row.

## Recommended decisions (owner delegated these to the plan; confirm in the prototype)

1. **Display** shows only the Live tier above. Everything else moves behind one closed
   "More display options" control that opens a dialog or a collapsed section.
   Tradeoff: a rarely used control costs one extra click; the console stays one screen.
2. **Prepared text** moves out of the Display column into context: an "Edit text" action on
   the Selected card. The duplicate "Output languages" group is dropped in favour of the
   two checkboxes.
3. **Queue** loses its header paragraph, "Arrows follow" line and long empty state. Each
   Library list row gets a labelled "Add" on hover and focus, always visible on touch and
   for the keyboard-highlighted row; plus `Shift+Enter`, which already exists on search.
   The empty state is one line.
4. **Tabs.** Recitations folds into the Duas tab as a second group ("Sets", with New set).
   Both are lists of named multi-slide items. This returns the strip to four tabs on one
   row. Tradeoff: one more list on the Duas tab; no new tab to find. Phase A shows it.
5. **Status row** is one line each: `ON AIR  1. Al-Fatihah · 1:1`. Detail goes in a tooltip.
6. **List rows** are one truncated line with the reference first, as in the prototype,
   with the full text in the preview on select. Tradeoff: less text visible per row; many
   more rows.
7. **Notices** is a text box and Add or Present, with Type, Mode, Timer, quick starts and
   saved notices behind "More".
8. **Header** keeps account, feedback, theme and help, and moves into a quieter top bar.

## Process changes (these are the real fix)

1. **Operator walkthrough gate.** `.claude/agents/operator-walker.md` acts as a first-time
   volunteer. It sees only the screen and the help menu, never the source or the plans. It
   runs the task list in `docs/qa/operator-walkthroughs.md` and returns a friction log. A UI
   PR is not ready until the friction log has no high-severity item. Missing controls (like
   "add to the Queue from the list") are exactly what it exists to find.
2. **Prototype comparison.** Every UI PR carries a side-by-side screenshot with the
   approved prototype at 1440x900 and 1280x720, and the budget script output.
3. **Owner checkpoint.** UI-surface PRs are not merged autonomously. The owner sees
   screenshots first. The standing "merge when good" still covers non-visual work.
4. **Realistic prototypes.** A prototype must use real content volume (Al-Baqarah, long
   hadith, full Ashura) and the real feature inventory, and must be walked with the same
   task list before the owner reviews it.

## Phases

0. **Baseline (now).** This plan, the walkthrough agent and task list, the AGENTS.md rules.
   Run the walkthrough on current `main` and file the friction log as the baseline.
1. **Prototype A, realistic.** Update the prototype branch: real corpus volume, every
   shipped feature placed in a tier, the recommended decisions above, add-to-Queue from
   list rows, text size at the top of Display. Measure its control count for the budget.
   Walk it with the operator walker. Owner reviews screenshots. Throwaway.
2. **Prototype B, majlis run.** A scripted evening on prototype A using only what ships:
   Quran, a dua, a hadith, a notice, Blank, refresh, second monitor. The friction log must
   be clean. Owner approves or sends it back.
3. **Diet slices**, each one PR behind the gate above:
   1. Display: Live tier only, "More display options", Prepared text into context.
   2. Queue: slim panel, "Add" on every list row, one-line empty state.
   3. Library: one-line list rows, status row, tab strip on one row, Recitations into Duas.
   4. Notices editor reduced to the basics.
   5. Budget script in CI as a non-blocking check, then blocking once stable.
4. **Real operator session** (#201), now on something worth testing.

The single-monitor stage (#236, blocked on #206) is unchanged and not in this plan.

## Not decided

- Whether a command palette ships in this reset or later.
- Exact "More display options" form (dialog or collapsed section). Prototype A tries both.
- Whether any Setup-tier control is cut outright. The owner decides per control from the
  inventory the prototype prints.

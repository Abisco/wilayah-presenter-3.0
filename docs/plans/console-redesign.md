# Operator console redesign

Status: built, except slice 10 (the single-monitor stage, #236, blocked on #206). Date: 2026-12-21, amended
2026-12-23 with what shipped (#237).

**Superseded in part by `console-reset.md`:** the behaviour below shipped, but the presentation
did not match the prototype. Read that plan before changing the console's look.

Implements the verdict on #191 and #200 (prototype variant C, branch
`prototype/200-console-layout-v6`, never merged). Part of #172. The real console
is rebuilt in place, slice by slice. There is no opt-in switch and no
compatibility layer for the old console: each slice replaces what it covers, and
`main` stays working after every slice.

## Goal

An experienced AV volunteer can run a majlis from one screen, with the same
keystroke count as v2, and can always tell what is on air and what is only
selected. The console has three columns that share a top and a bottom edge:

- **Library (left).** Content-type tabs (Quran 1, Hadith 2, Duas 3, Notices 4,
  Recitations 5, in a strip that wraps to a second row) that only change what the
  panel lists. A search box scoped to the active
  tab replaces the list instead of dropping a menu over it. The slide list shows
  each slide's text and a dot on the one on air.
- **Stage (centre).** Status row (On air | Selected), the preview, an action row
  (Previous, Blank, Present, Next, with the neighbouring slide's text), and one
  fixed slot below for the #217 size warning or an idle caption. The stage never
  moves or resizes.
- **Right column.** Display controls and the Queue.

## What the prototype proved, and what it did not

Proved by driving the prototype: the layout, the alignment rules, the fixed
stage, scoped search, `Alt+1`-`4` tabs (the console now has five tabs, `Alt+1`-`5`). See the README on the prototype branch.

Not proved: any operator use (#201 is the real test), real two-display
placement, real OBS cropping, phone widths, screen readers, more than four
tabs, content beyond ten surahs, eight hadith and two duas. The prototype also
did not cover Recitations (decks), custom text creation, the follow room, the
header, or help. This plan keeps all of those as they are.

## The biggest finding: v3 has no "selected versus on air"

The prototype separates `cursor` (selected) from `live` (on air). The real
console does not. Today the output window renders the session's active
content, so whatever the operator selects is on air at once, and there is no
blank. The central rule of the redesign, "selecting never changes what is on
air", is therefore a **session-model change**, not a layout change. It touches
the output, persistence, the follow room publish, and the per-content look
layering from #222. It is the live-safety risk in this plan and gets its own
slices first, before any new UI relies on it.

## Non-goals

- No change to the live output's look or renderer. Parity first.
- No saved playlists, saved announcements or scratch area. The prototype's
  "Scaling notes" are constraints on the shape (below), not scope.
- No global "find anything" search (`Ctrl/Cmd+K`). Search is scoped per tab.
- No change to the header, account, feedback, theme, help or follow room
  surfaces, other than the help copy these slices need.
- No change to `use-presenter-session.ts` structure beyond adding the live
  pointer and its actions. Splitting it stays with #174 step 3.
- No second visual restyle. The design system and tokens stay.

## Inputs needed from user

1. **#206**, single-monitor OBS support. Blocks only slice 10 (#236).
2. **#201**, the recorded 15-minute JCC session. Not a gate. It is the real
   test of this design and slices 5 to 9 are already on `main`, so what it finds
   becomes follow-up work, not a rework of this plan.
3. Confirm the decisions marked "Confirm" below.

No provider setup.

## Start conditions

1. This plan was merged (#225).
2. Nothing else. #203 did not gate this plan (see "Order against #203").

## Decisions

### D1. Rebuild in place, no switch

Each slice replaces the part of the console it covers and deletes the code it
replaces in the same PR. Why: the maintainer has chosen to break anything the
redesign needs rather than carry two consoles, and an opt-in switch would only
add a second code path to test and drift. The cost was that `main` showed a
half-redesigned console between slices 4 and 9: the new layout with the old
search and tools still in the left column until slices 5 to 9 replaced them. Each
slice left every control reachable, so the half-state was ugly, not broken.

### D2. The session gets a live pointer (slices 2, 3)

Session state gains the id (and snapshot) of the content on air, plus an
explicit `blanked` flag. The output, the follow room publish and the #222 look
resolution read **live**, never the selection. Slice 2 is the pure model change
and keeps live equal to selection in the old UI, so the risky reader change can
be reviewed and tested alone before the new UI exists. The new actions are:

- `select`: moves the selection only. Output unchanged.
- `present`: live becomes the selection. `Enter` and the Present button.
- `step` (Next, Previous, arrows): moves the selection one slide and, if
  something is on air, carries live with it (v2 behaviour, confirmed on #191).
  If nothing is on air, it only moves the selection.
- `blank` / `unblank` (`B`, the Blank button): the output shows the output's
  background colour (black by default, #186) with no text. Blank is a visible
  state in the console ("On air: Blank"), never silent. Presenting while blank
  unblanks, and so does a Next or Previous that moves. A step that has to wait
  for a fetch (a sparse source boundary) remembers whether the hall was blanked
  when it was pressed: it unblanks when the item lands, unless the operator
  blanked during the fetch.

Persisted session version 6 adds the fields (version 5 was already taken by the
output background default). An older stored session loads with live equal to
the selection and not blanked. So does a session written by a newer version than
this build knows. That one-line default is kept even though old-console
compatibility is not a goal, because a refresh during a majlis must never blank
the hall. A stored live pointer that cannot be trusted (a queue entry that no
longer exists, or a custom-content snapshot that cannot be read) also falls back
to the selection. A session with no live content renders the existing idle
output, not a loading state.

Slice 3 (#229) added `blanked` to the session as its own boolean, never as a
state of `live`. `live: null` means nothing was ever put on air and `blanked`
means the operator cleared the output, and they are tested apart so a blank can
never be read as "not hydrated yet". `live` keeps what unblank brings back.
`blanked` is an additive optional field of persisted version 6, so there is no
version 7: a version 6 session saved before this slice has no field and loads
unblanked, an older or newer version loads unblanked, and an unreadable live
pointer still keeps a stored blank, because a refresh must never turn a blank
into text. A version 6 `blanked` value that is present but not literally `false`
also loads blanked, so a corrupt value fails closed. The follow room carries
blank in the existing `current_item_payload` (a `blanked` item with no text, and
text-free strip rows for the live content), so no database migration was needed.
The realtime parser accepts empty text only on items and rows flagged
`blanked`; everything else stays strict. The database read is an unvalidated
cast and cannot reject, so both paths end in the shared snapshot normaliser
(`createFollowRoomSnapshot`), which empties the title, source label, summary and
segments of any item or row flagged `blanked` and drops the row's readable
`item`, even if an older or hostile payload still carried text. The audience
page also never renders a blanked item's title or source, and labels a blank
strip row "Blank" in every state.

Why not leave selection as live and add only a preview: the whole point of the
redesign is that a volunteer can look ahead without the hall seeing it.

### D3. Keys

Bare keys are for live actions and are ignored while typing. Anything that
browses uses a modifier. This keeps v2 parity and the rules in the prototype
README.

| Key                   | Action                                                             | Status                                        |
| --------------------- | ------------------------------------------------------------------ | --------------------------------------------- |
| `←` `→`               | Previous, Next (carry live)                                        | exists                                        |
| `0`-`9` outside input | start reference search                                             | exists, keep                                  |
| `Enter` in search     | select **and present** the top (or arrow-selected) result          | shipped (#231), confirm with the operator     |
| `Enter` elsewhere     | present the selection                                              | shipped (#230)                                |
| `B`                   | blank / unblank                                                    | shipped (#229)                                |
| `F`                   | open output                                                        | exists                                        |
| `Alt+1`-`Alt+9`       | library tab (physical key, so Option+digit on a Mac does not type) | shipped (#232); five tabs use `Alt+1`-`Alt+5` |
| `Alt+Q/W/E/R`         | text sizes                                                         | exists                                        |
| `Shift+Q/E`           | toggle Arabic / translation                                        | exists                                        |

Confirm: `Enter` in the search box presents. The quick-present flow and v2 are
"type `2:255`, Enter, it is on air". Clicking a result only selects. This also
removes the #185 hover bug by construction, because Enter uses the keyboard
selection and never the hovered row.

### D4. Library tabs come from data

A tab registry (id, label, shortcut, lookup) drives the strip. Each content type
registers its own lookup: reference jump, text search, and a browse shape
(Quran surah then verse, hadith collection then number, dua a flat list, notices
a list of sets). Past what fits in a row the strip wraps (#235); only the first nine get
`Alt+digit`. Tabs do not own list state, and the Queue is not tied to a content
type. This is the cheapest way to keep the prototype's scaling answers open.

### D5. Search is scoped and async

The search service takes a scope (the active tab's content type) and returns a
promise, so a local index or a server can answer without the UI knowing. Slice 5
adds the scope to the existing service and does not rewrite matching. Better
Arabic normalisation and ranking are separate work, tracked on #191, and the
tab registry means they land per type without touching the panel.

Confirm: a reference-shaped query (`2:255`) typed in a non-Quran tab shows one
line "Looks like a Quran reference: search Quran" rather than returning nothing.

### D6. Browse lists: the Quran is the whole surah, sparse sources still need windowing

Quran: the whole surah, because the corpus is local and holds every verse once it has
loaded (slice 5 lists all 286 verses of Al-Baqarah plus its Bismillah, with no paging).
Sparse sources (hadith, duas) in #232 and #233 still need windowing: they load from the
cloud corpus in pages, so a long work would silently show part of its lines if its
list were built the Quran's way. Those slices reuse the existing fetch (`getContentItem`
by sequential id) but not the existing hydration, which fetches one neighbour and turns a
failure into nothing; slice 6 (#232) adds a window that pages and reports loading, end and
error (see Slice 6 decisions).

### D7. No Browse/Playlist toggle: arrows follow where you last picked from

Today a header toggle (Browse, Playlist) decides what Next and Previous follow.
The redesign removes the toggle. Selecting a slide in the Library makes the
arrows follow the Library order. Selecting an entry in the Queue makes them
follow the Queue order. The Previous and Next cards already show the neighbouring
slide's text, so the operator sees where the arrows will go before pressing.
Why: a mode the operator must set and remember is a live-safety trap ("why did
Next jump to a different dua?"), and where you last clicked is what people
expect. The session's existing mode field stays internally and is set by the
selection's origin. Tradeoff: an operator who wants to run the Queue from the
top must click its first entry, so the Queue header also gets a "Start" button
that selects and presents entry one. Ask the JCC operator about this one first.

### D8. Stage placement

The stage never moves. The preview uses the real output renderer and the
#217 fit warning slot from the prototype. The dual-monitor stage shows the
selection with a thumbnail and caption of what is on air. The single-monitor
stage (on-page output region, outlined for the OBS crop, with a Selected, not
on air bar) waits on #206.

### Slice 4 decisions (#230)

Slice 4 builds the three-column shell on the model slices 2 and 3 added. What it
decided beyond D1 to D8:

- **Select and present are separate everywhere.** Clicking a result, a strip
  tile, a queue row or the mode toggle only selects. `Present` and `Enter` put
  the selection on air; `Next` and `Previous` carry live only when something is
  on air, and a step that goes nowhere changes nothing. The explicit
  present-now controls (search-result Present, custom content and deck "Present
  now", chorus) stay present actions, because their label says so.
  Tradeoff: an operator used to "click = on air" has one more key to press.
  Consequence: a selection that is not on air is visible (saffron **Selected**
  card, green **Present**), so the cost is a glance, not a surprise in the hall.
- **Timers start at present time.** A selection holds an idle copy of a timer.
  The running copy is created by `present`, so browsing past a countdown never
  starts or restarts it. Presenting the same content again keeps a running timer;
  an explicit present-now restarts it.
- **`/output` tells "nothing live" from "not hydrated yet".** `live: null`
  keeps the idle message; a live pointer whose content has not resolved paints
  the background only (`data-output-state="hydrating"`), never text or a loading
  message.
- **Display reads live, except Prepared text.** Layout, style, size, language and
  background describe and edit what the hall sees, so their reads follow the live
  item. Prepared text edits the **selected** slide, the one the preview shows,
  and says so ("Editing selected: <title>", plus whether it is also on air). An
  edit updates every holder of the content id, so editing the slide that is on air
  still reaches the hall. Tradeoff: preparing the next slide while one is on air
  works, but an operator who selects another slide and then edits text changes
  that slide, not the one in the hall.
- **Quran and Hadith edits are session-local, and live only while the slide is
  selected or on air.** On main the edit already reached the hall (the plan for
  text annotations calls it session-local on purpose) but was lost at the next
  step or present. It now survives Present and selection changes while the slide
  is selected or on air, and is dropped once it is neither, returning to library
  text. Unedited library text is never copied into the session, so a snapshot
  can never silently diverge from the corpus. Tradeoff: an edited verse the
  operator navigates away from loses the edit, which the Prepared text note says.
  Persisting edits across slides waits for the persistence work (U5).
- **Removing the row that is on air keeps its content on air.** This holds when
  the row was also the selection: live detaches from the row, like removing any
  other on-air row, and only the selection moves to the neighbour, so the next
  row goes on air with Present, never by housekeeping. A per-row output look
  moves onto the live pointer, so the hall keeps the look the row had, and the
  follow strip points at the detached item, not the neighbour row. Tradeoff: after a removal
  the Present button turns green until the operator presents the neighbour.
- **Present while blanked and already on air only unblanks.** Rebuilding live
  from the selection would drop the look a present-now item went on air with.
- **A step that waits on a fetch lands only if the hall is where it left it.**
  The request records what was on air; if nothing was, or something else is by
  the time the item arrives, the step moves the selection and leaves the hall alone.
- **Enter lands on Present after a pointer click.** A clicked card keeps focus in
  Chrome, so Enter would re-click it (or re-step after Next or Previous). After a
  pointer click on a card, Next, Previous or Blank the console moves focus to
  **Present**. A keyboard activation (`click` with `detail` 0) keeps focus where
  it is, so Space on a focused Next steps again instead of presenting. Enter on a
  button the operator focused themselves still activates that button, and the
  help text says so.
- **Edited religious text never enters a content cache, and says so.** The
  session-held edit lives only on the selection or live snapshot. The fetched-content
  caches (in memory and persisted) skip it, so a dropped edit cannot return from a cache
  and the console cannot disagree with a `/output` window that fetches library text.
  Resetting to the original, or Present now from a library card, drops the held copy,
  and a queue row never receives one. The On air and Selected cards carry an **Edited**
  tag while the text differs from the library. Tradeoff: an edit does not survive
  navigating away.
- **No TTL on an unpresented edit.** An edit made while the slide is selected survives
  a reload for as long as the slide stays selected. To confirm with the maintainer.
- **Follow room devices always show the library text.** The follow room publishes
  segment text, not Prepared text, and keys its publish on `updatedAt`, which the
  editor does not bump. So a device never sees an operator's edit while the hall does.
  Intended and safer: an unreviewed edit never reaches personal devices. Recorded, not
  changed; the help text says so.
- **Show only buttons need the selection on air.** They change the global display
  while reading the selected slide's text fit, so with the selection off air they
  are disabled, with the reason on screen, rather than changing the hall by
  surprise. `/output`
  never acts on Enter: it only follows the console.
- **Enter is also left to tabs, options, menu items, switches, checkboxes, the
  help and account dialogs, and an IME that is composing.**
- **A stalled hydration is shown on the console only.** If the on-air item stays
  unresolved for 3 seconds the status row says "Hall shows background only."
  (the consequence first, short enough for the fixed card at 390px);
  `/output` stays background only.
- **The stage previews the selection even while blanked.** The blanked preview
  block is deleted; blanking shows in the status row and the Blank button, and
  the stage never changes size.
- **Header "Present" is now "Output".** With a real Present button in the stage,
  two buttons called Present would be ambiguous. Its title (`Open the live
output window`) is unchanged, so flows and screen readers still find it.
- **`SlideTextSummary` is dropped.** The larger preview, neighbour text in the
  action row, the strip tiles and Prepared text carry the readable text.
- **Right column is Playlist, then Display**, in one scrolling panel, so every
  control stays reachable. Slice 8 moves the Queue and slice 9 deletes the Tools
  panel. The Display panel uses container queries, so it stacks inside a
  300px column instead of keying off the window width.
- **Three columns from 1280px; two from 1024px.** The centre column needs about
  480px for its action row, so below 1280px the Playlist and Display panel drops
  under the other two columns and the page scrolls, instead of squeezing the stage
  to a sliver. Below 1024px everything stacks, with the stage first. Tradeoff: at
  1024px the Display panel is a scroll away.
- **The stage is a fixed set of slots.** The status row, a 16:9 preview slot, the
  action row and the 56px text-size warning slot never change size. The output is
  letterboxed inside the preview slot, so a 16:10 or 4:3 output window does not
  push the action row down. Below 640px the action row is two lines of two, in tab
  order: Previous and Blank, then Present and Next. When the window is too short, the whole centre
  column scrolls, with a shadow that shows more is above or below, rather than
  clipping one card.
- **Console preview label.** The console frame is labelled `Selected slide:`
  and only `/output` says `Live output:`, so assistive tech and the flow scripts
  cannot mistake the preview for the hall.

Deferred: the queue move and mode toggle removal (slice 8), the single-monitor
stage (slice 10). The Library tab and on-air dot landed in slice 5.

### Slice 5 decisions (#231)

Slice 5 replaces the old search section and the preview strip with the Library.
What it decided beyond D1 to D8:

- **The list shows every slide of one surah, so there is no paging.** The strip
  built a window of neighbours one step at a time and paged earlier and later. The
  Library builds from the Quran library, which holds every verse once it has
  loaded, so it lists the surah's Bismillah (the slide the arrows step through for
  every surah except Al-Fatihah and At-Tawbah) and all its verses. Until the
  library loads the panel says "Loading the Quran" instead of a short list. If a
  load fails, the list counts the verses it does hold and says "Only X of Y verses
  are loaded here" in an alert, so a short list is never mistaken for a full one.
  A test checks all 114 surahs of the served corpus, Al-Baqarah (286 verses plus
  its Bismillah) included.
- **The surah picker only changes the list.** Picking a surah never moves the
  selection or the hall. A selection that moves from outside (Next, the playlist, a
  search result) takes the list to its surah, and the list scrolls to the selected
  row only when it is out of view, inside its own container, so a clicked row never
  slides under the pointer and the stage never moves.
- **Search replaces the list, and Enter never uses the pointer.** Enter presents
  the keyboard-highlighted result (the first until an arrow moves it) and Shift+Enter
  adds it to the playlist. The old code moved the highlight on `mouseenter`, which was
  #185; hover is now styling only. Results lag typing by a 220 ms debounce. While
  they are stale the old rows are dimmed, nothing is highlighted and the status says
  "Searching…", so what Enter would present is never shown wrongly. Enter on a typed
  Quran reference (`2:255`) runs that search and presents the verse, never the result
  for `2:25`. For any other term Enter waits: it presents nothing the operator has
  not seen, highlights the first result when they land, and the next Enter presents
  it. A failed search shows an error line and Enter retries. The decisions are a pure
  reducer in `library-search-state.ts` and the debounce and Enter races are a plain
  class, `library-search-runner.ts`, both unit tested. A surah number or name is a
  free-text term here, so Enter inside the debounce waits and the operator presses
  Enter again when the results appear; the reference rule is deliberately not
  widened. A repeat search for the term on screen (the corpus cache changing) keeps
  the highlight and never restarts the debounce. Clicking a result only selects and
  leaves the results up, so the operator can preview several. Enter clears the box
  and drops focus so hotkeys work again.
- **The search service takes a scope.** `filter` became `scope`
  (`PresenterSearchScope`), the filter menu was removed, and the Quran tab passes
  `quran`. Matching is unchanged. It was already async.
- **An interim "Hadith, duas & more" tab keeps everything reachable.** The old
  search was the only way to reach hadith, duas, ziyarat and created text, and the
  Hadith and Duas tabs are slices 6 and 7. Deleting the search without it would
  have left no way to present them from `main`, which breaks D1. The tab is search
  only, scope `other` (everything except the Quran), and slice 6 replaces it with the
  tab registry. Tradeoff: one throwaway tab, and `long-text-fit` needs to click it
  for its hadith step.
- **A digit outside any field starts a Quran search**, switching to the Quran tab
  first, because a bare digit is a Quran reference.
- **Rows are one tab stop.** The list is a single tab stop on the selected row, with
  arrow keys, Home, End, Page Up and Page Down moving focus, so a keyboard operator does not tab through
  286 verses. Enter or Space on a row selects it and focus stays put, matching the
  slice 4 rule that only a pointer click moves focus to Present.
- **The on-air mark is a dot and a word.** Green "On air", or red "Blank" while the
  hall is blanked, so colour never carries it alone.
- **Chorus actions moved.** The Chorus and Back buttons lived on the strip's rail.
  They now sit in a row under the stage, shown only when they apply.
- **The left column splits 2:1.** The Library takes two thirds and Tools one third
  on a tall window, so the list shows more than a couple of verses at 1280x720. Tools
  scrolls inside its own panel until slice 9 removes it. (Superseded: Tools is gone,
  and the Library takes the whole left column.)
- **The follow room strip is unchanged.** Only the console strip was deleted. The
  follow room still builds its window from what is on air.

Removing the interim "Hadith, duas & more" tab with #232 (done in slice 6, below):

- [x] `components/library-panel.tsx`: the `tab === 'other'` branch and its hint.
- [x] `services/library-tabs.ts`: the `other` entry and the `'other'` id.
- [x] `shouldSearchLocalContent` in `presenter-app.tsx`: the `'other'` case. The function is
      gone; the app uses `shouldSearchLocal` from `presenter-content-search.ts`.
- [x] `services/presenter-content-search.ts` and `presenter-search.ts`: the `'other'`
      scope, its kind filter, and its test. `more` replaces it, see slice 6.
- [x] `scripts/qa/operator-console.ts`: `otherSearchInput` and the `tab` parameter of
      `presentFromSearch`, with their callers in `long-text-fit` and `hadith-dua`.
- [x] The help sentence "search only for now" in `services/operator-help-content.ts`.
- [x] The Quran-reference hint (D3) that replaces it, and the flow docs that name the tab.

The scope filters out `quran_verse` items by kind, so a signed-in cloud corpus that
carries its own Quran verses never shows them under Hadith, duas & more.

Deferred: Alt+digit tab keys, the "Looks like a Quran reference" hint in another tab
and the tab registry (slice 6); browse lists for hadith, duas and notices (6, 7);
adding from a browse row (slice 8).

### Slice 6 decisions (#232)

Slice 6 makes the Library's tabs data, adds the Hadith tab and puts the tab keys on
`Alt+1` to `Alt+9`. What it decided beyond D1 to D8:

- **The registry owns a tab's whole lookup.** `libraryTabs` in `services/library-tabs.ts`
  holds, per tab, an id, a label, a shortcut (the first nine get `Alt+1` to `Alt+9`, the
  rest none) and a `lookup`: the search scope, its label and placeholder, whether a typed
  Quran reference gets the hint, and a browse shape (`quran`, `sequence` or `search-only`).
  The panel draws the strip, the search box and one body per tab from that data. A tab
  that reuses a browse shape needs no panel change (a test renders a fourth tab to prove it);
  a new shape adds one body component and one branch in `library-browse-body.tsx`.
  Tradeoff: the shape list is closed, so a content type with a different list needs a body
  first. Consequence: #233 adds Duas and Notices as registry entries.
- **Tab keys read the physical key.** `Alt+digit` matches `event.code` `Digit1` to
  `Digit9`, so Option+digit on a Mac, which reports a symbol as `key`, still switches and the
  symbol is not typed. It runs before the typing guard so it works inside the Library search
  box, but only there and outside text fields (`resolveLibraryTabKey`, a pure function over a
  described target): in the prepared text editor, custom content and deck textareas, and any
  other input, select or contenteditable, Option+digit still types its symbol and no tab
  changes behind the operator. A dialog or popover (`role="dialog"`, `alertdialog`,
  `<dialog>`, `aria-modal`) keeps its own keys. A digit with no tab (Alt+9 with three tabs) is
  not handled and not cancelled. Bare digits are still not tab keys: they start a Quran
  reference search. Tradeoff: Alt+digit is no longer usable by anything else on the console
  surface; the key is the physical position, so on AZERTY it is the unshifted top-row key
  whatever character it prints.
- **A tab switch changes only the list.** It never moves the selection or what is on air,
  and it keeps the typed text: the same text is searched again in the new tab's scope. That
  is what makes "Search Quran" in the hint useful (type `2:255` in Hadith, switch, see the
  verse) and it means `Alt+1` after a mistyped tab does not lose the query. The Clear button
  and Esc empty it. This replaces slice 5, where a tab click cleared the box. Every tab's
  body stays mounted and hides, so a tab keeps its loaded hadith and its
  chosen surah. Tradeoff: the hidden Quran list keeps 287 rows in the DOM.
- **Search is scoped by kind as well as by query.** `isKindInSearchScope` is applied to
  every result after the corpus, local and Quran sources are merged, so a signed-in corpus
  that carries its own Quran verses, or a hadith whose text contains a surah name, never
  crosses tabs. `quran` lists `quran_verse` only, `hadith` lists `hadith` only and `more`
  lists everything else.
- **The hint is a button in the tab, not a redirect.** A verse reference typed in a tab that
  is not the Quran shows "Looks like a Quran reference. Search Quran". Pressing it opens the
  Quran tab with the text kept and focus in the box.
- **The tab strip wraps (changed in #235).** Slice 6 made the strip `overflow-x-auto` with
  non-shrinking buttons that scrolled to the active tab (`revealStripItem`). Five tabs need about
  370px and the Library column gives 278 to 336px, so Recitations (the fifth) was cut off to
  "Recit" until picked, which is not acceptable on a live console. The strip now wraps
  (`flex-wrap`): every tab is always fully visible, rows have one height, there is no sideways
  scroll, no fade, and `revealStripItem` and its tests are deleted. Alt+digit and each tab's
  accessible name and `aria-keyshortcuts` are unchanged. Tradeoff: where the tabs do not fit, the
  strip is a second row about 28px tall and the list below it is 28px shorter, inside the Library
  box; nothing outside the box moves (QA steps 68 and 58 assert this). Trimming padding and font
  to keep one row was tried and still needed 351px.
- **Hadith browse windows around the pick.** The corpus has no listing call, only
  `getItem` by id, and hadith ids end in `:hadith:N`, so the Hadith tab opens at the
  tab's start hadith (Al-Kafi 1/2/1/1) or the selected hadith and fetches the numbers either
  side one by one (`SparseSourceWindow`, an injected-fetch class tested without a DOM).
  It keeps one contiguous run, opens four each way and pages ten more on request, both
  directions. Each edge says what it is doing: a button, "Loading earlier hadith", the end of
  the chapter, or an alert with Retry. A pick outside the window reopens it around the pick;
  a pick just past an edge extends it, so the arrows and the list stay together. The list
  scrolls only its own container, keeps one tab stop on the selected row, rows added above
  keep the row being read where it is, and focus moves to Present only after a pointer click.
  Tradeoff: no collection or chapter picker, because nothing can list works; a larger corpus
  is reached by search, after which the list follows the pick. Revisit when a listing call
  exists, probably with #233's work for duas.
- **An end is a best answer.** The resilient corpus library turns a failed cloud fetch into
  `null`, the same answer as a missing hadith, so a flaky connection can look like the end of the
  chapter. The edge says "Nothing found after hadith N. This may be the end of the chapter, or a
  slow or failed connection." and offers Check again, which fetches only the next hadith and
  says what it got ("Checked again: no hadith 10 either", or "Found hadith 10" and the Load
  button back). The window stays one contiguous run, so when items loaded beyond a hadith that
  did not, they are dropped and the edge says it is a gap or a slow connection, not the end.
  The adapter's real fix (report failure apart from absence) is #247.
- **A real Next defect, fixed here.** A hadith picked from search was in the navigation list twice
  (the library copy and the fetched copy that `selectContent` caches), and the neighbour lookup
  returned its twin, which the Next card reads as the end of the source. Previous worked because
  it used the first copy's index. The lookup now dedupes by id. The same fix covers any source
  opened from search, such as Ziyarat Ashura. On-demand neighbour fetching also accepts
  `:hadith:N` ids, which only `:passage:N` ids had before.
- **A temporary "More" tab kept duas and ziyarat reachable until #233.** It was search only, scope
  `more` (everything except the Quran and hadith), and notices were not searchable from it. #233
  replaced it with the Duas and Notices tabs and deleted it, the `more` scope, its search profile and
  the `search-only` browse variant (see "Slice 7 decisions"), and re-pointed `quick-present` steps 53
  and 58 and `library-tabs-console.ts`.
- **A tab's search lives in the registry.** `lookup.search` is a profile: whether to search the
  Quran, the corpus works to ask for, whether local content counts, and the kinds a result may
  have. The search code resolves a scope's profile from the registry and holds profiles only for
  scopes with no tab, so #233 registers Duas and Notices and edits no search code. The
  `LibraryTabId` type is derived from the registry, and the QA helpers take a tab id as a string
  and read it from `data-library-tab`, so a name no tab has fails the wait.
- **The strip is a nav of toggle buttons, by design.** Buttons carry `aria-pressed` inside
  `nav[aria-label="Library content types"]`. It is not an ARIA tablist: the tabs share one
  search box and one Library group (named after the active tab), the panel is not swapped per
  tab, and there is no arrow-key roving between tabs. The buttons therefore have no
  `aria-controls`, which would have pointed three controls at one group. Every button is a tab
  stop and Alt+digit is the shortcut. Real tab semantics would need a panel per tab and roving
  focus; revisit if the registry grows past a handful.
- **The tab is remembered.** The active tab id is stored in the console's local storage
  (`wilayah-presenter:v3:library-tab`). With nothing stored the console opens the tab that
  owns the selection (a selected hadith opens Hadith). An id that no longer exists falls back
  the same way, so removing a tab in #233 cannot strand anyone, and an unreadable store is
  ignored.
- **Paging buttons keep focus.** An edge's one button stays mounted and focusable while it
  loads (it is `aria-disabled` and says "Loading…"), and Retry at the top keeps its alert and
  returns focus to the list. A button that unmounted would drop focus to the page, where the
  next Enter presents the selection live.
- **Sequence titles keep their number.** The Previous and Next cards shorten the name and
  never the reference, as for verses: "Al-Kafi Hadith 5", not "Al-Kafi - Ha…"; the full title
  stays in the label and the hover text.
- **The strip's tab label is the only visible shortcut cue.** Each tab has `title="Hadith
(Alt+2)"` and `aria-keyshortcuts`; the shortcut list in Help has a Library tabs group. No
  digit badge on the tab, to keep the strip narrow.

Deferred: a collection and chapter picker for hadith; arrow-key paging at the end of a hadith list (the Load buttons are tab stops); reporting a failed
corpus fetch apart from a missing item (#247).

### Slice 7 decisions (#233)

Slice 7 adds the Duas and Notices tabs and removes the temporary More tab. What it decided:

- **What dua data the console holds.** The bundled local corpus has Ziyarat Ashura (140
  passages, `ziyarat:ashura:passage:001` to `140`) and nine Al-Kafi hadith. In Ashura 136 passages
  are Arabic and English lines and four (107, 114, 124, 133) are English-only rubric lines titled
  "Instruction N". Kumayl and eight other reviewed works (Tawassul, Jawshan Kabeer, Nudba, Jamiah
  Kabeera, Mujeer, the Twelfth Imam dua, Aal-e-Yasin, Ahad) exist only in the online corpus, and
  `@wilayah/data/browser` does not export them. The old "Kumayl" placeholder therefore found nothing
  locally. The Duas placeholder is now "Ashura or a phrase", and an empty Duas search says the console
  holds Ziyarat Ashura and that others come from the online library. Tradeoff: the hint cannot say
  whether the online library is down or simply lacks the work, because the corpus adapter does not
  report failed against missing (#247, not fixed here).
- **Duas is a sequence browse from Ashura line 1, with no work picker.** Same as Hadith: the corpus
  cannot list works, so the tab starts at a fixed id and pages by line with the same edges and
  windowing. Opening a line from search keeps its neighbours. A picker waits for a listing API.
  Tradeoff: with a cloud corpus the operator reaches Kumayl by search, and the list then follows.
- **Notices is the editor and a saved list, not a search-only tab.** The tab body shows the **New
  notice** editor, then Quick starts and Saved items, then **Saved notices** (announcements, custom
  text and notes, newest first, from the custom content library). Search is scoped to saved
  notices and local content. Choosing a notice in the list selects it like any Library row. Because
  Notices browses its own items, the `search-only` browse variant had no user and was deleted with
  the `more` scope, its profile and its `presenter-content-search.ts` cases. Tradeoff: the list shows
  only what the custom content library holds on this device (or the signed-in account), so a
  signed-out device with no saves shows an honest empty state instead of "nothing".
- **The Announcements tool is gone.** Tools keeps Recitations only (#235 retires it), so its section
  nav, scroll logic and the announcement props were removed from `OperatorToolsPanel`. The form's
  Add to Queue against Present now separation and the no-layout-shift behaviour (#243) are unchanged
  and are now asserted in the Notices tab by `quick-present` steps 65 to 68 and `dual-monitor`
  steps 9 and 12.
- **Nothing is cleared silently.** The editor used to wipe the text fields on a switch to Timer
  mode and when a salaat option was applied, and a Quick start or saved item replaced typed text
  without asking. All three are gone: mode switches keep the draft, and loading a Quick start or
  saved item over a draft that differs from what was loaded (`isCustomContentDraftPristine`) asks
  Replace draft or Keep draft, with focus on Keep draft. Only the **Clear** button empties it.
  Tradeoff: one extra prompt when an operator deliberately swaps a typed draft for a template.
- **Registry drives the rest.** Duas is Alt+3 and Notices Alt+4. Each tab declares the content-id
  prefixes it owns (`idPrefixes`), which replaced a hard-coded list in tab persistence, and an
  optional empty-search hint. The shortcut list in Help is generated from the registry. A stored
  `more` tab id from a previous version falls back to the tab that owns the selection, so reloading
  after deploy strands nobody. The console and output windows need one reload.
- **Review round (#248).** Answering the Replace or Keep prompt returns focus to the chip that asked
  (Escape is Keep), because focus left on the page would make the next Enter present the selection.
  A salaat countdown stores its prayer time, not the seconds left, and is worked out again at Present
  now; it refuses once the prayer has passed and cannot be queued (a queued countdown would start
  later with the old duration). Enter in a single-line field no longer submits: Present now is a
  button, never a form submit. Notices are owned by kind (`ownedKinds`) as well as by id prefix, since
  cloud-saved notices have bare ids. Rubric lines show an Instruction tag and can still be presented
  (open question for the owner in the PR). An unsent notice draft is kept in local storage
  (`wilayah-presenter:v3:notice-draft`, versioned, ignored when corrupt) and restored with a note after
  a reload; Clear, Present now and Add to Queue remove it, and a salaat-derived draft is never kept.
  The earlier end of a list that opens at item 1 says "Start of <work>" and drops the
  failed-connection wording; it only appears where an earlier item could exist. The Notices tab puts the
  editor first (Type, Mode, Title, Text and Present now fit the Library at 1280x720 without
  scrolling), then the Quick starts, which wrap and no longer carry a Built-in tag (it is in the
  tooltip), then the saved notices. A pinned Present now was tried and dropped: it covered the text
  field.
- **File caps went down.** `presenter-app.tsx` 2841 to 2692 and `custom-content-panel.tsx` 1131 to
  1007 in `eslint-file-length.config.js`; the quick starts, draft-state and notice list code are
  new small files.

Deferred: a work picker for Duas (needs a corpus listing API); Kumayl and the other works checked end
to end (need the online corpus); reporting a failed corpus fetch apart from a missing item (#247);
saved notices for a signed-in account were not tested.

### Slice 8 decisions (#234)

Slice 8 removes the Browse and Playlist toggle and renames the Playlist panel to
the Queue, with a Start button. What it decided beyond D7:

- **The session's `mode` stays, with no version bump and no migration.** The
  field was already set by where the last selection came from: picking a
  Library slide (`select-content`) writes `source-browse`, picking a Queue row
  (`select-entry`) writes `playlist`. Removing the toggle therefore deletes the
  `set-mode` action, the `kind: 'mode'` select target and the enter-mode
  helpers, and nothing else in the pure model. A stored session of any version
  loads exactly as before, with live unchanged and on air content preserved, so
  there is no deploy skew on the persisted shape. The one new rule is on load: a
  `playlist` session whose Queue has no readable rows follows the Library
  instead, because stepping an empty Queue would have moved the selection to
  the Library position and carried live with it. Selection and live are
  untouched by that rule. Tradeoff: the field is still named `mode`, so the name
  outlives the feature it described; renaming it would force a persisted version
  bump and the deploy-skew risk above for no behaviour change. Slice 11 can
  rename it with the next version bump.
- **The arrows are specified by transition, and each is tested** in
  `presenter-arrows-follow.test.ts` and `presenter-arrows-follow-persistence.test.ts`:

  | Last action                                | Arrows follow | Selection                              | On air             |
  | ------------------------------------------ | ------------- | -------------------------------------- | ------------------ |
  | Pick a Library slide or search result      | Library       | that slide, becomes the Library anchor | unchanged          |
  | Pick a Queue row                           | Queue         | that row, `activeIndex` set            | unchanged          |
  | Pick a notice or other temporary slide     | Library       | that slide; the anchor is not moved    | unchanged          |
  | Next or Previous                           | same list     | one step along it, no step at the end  | carried if on air  |
  | Remove a row above or below the selection  | unchanged     | same slide, `activeIndex` shifts       | unchanged          |
  | Remove the selected row, more rows remain  | Queue         | the row that took its place            | unchanged          |
  | Remove the last remaining row              | Library       | the Library anchor                     | unchanged          |
  | Remove the on-air row                      | unchanged     | as above                               | kept, detached     |
  | Start, Queue empty                         | unchanged     | unchanged                              | unchanged          |
  | Start, Queue has rows                      | Queue         | row one                                | row one, unblanked |
  | Start, row one already on air and selected | Queue         | row one                                | unchanged          |
  | Start, row one selected and blanked        | Queue         | row one                                | unblanked, as is   |

  The arrows never fall through to the other list at the end of the one they
  follow. A step at the last Queue row changes nothing, because jumping to the
  Library there would be the "why did Next jump to a different dua?" trap D7
  exists to remove.

- **Start is a present action, so it takes focus like one.** Every Start
  activation, pointer or keyboard, moves focus to **Present**, because Enter on
  a focused Start would restart the Queue from row one. Row clicks move focus
  only for pointer clicks. Start is also a no-op, shown disabled with the reason
  on screen, in three cases: the Queue is empty; the Queue is already running
  (the on-air slide is a Queue row in Queue mode), so an Enter meant as Present
  can never send the hall back to row one; and row one has not loaded yet, so
  Start cannot put a background-only hall on air. Row one's content is hydrated
  as soon as it is the first row. Start is "click row one, then Enter": a held
  edit of a religious row stays only if it belongs to that selection, otherwise
  the library text goes on air.
- **The Queue panel and the arrows say which list the arrows follow.** "Arrows
  follow: Library" or "Queue" (`data-arrows-follow`) in the panel, and a tag on
  the Next and Previous buttons themselves, so the operator sees where an arrow
  goes before pressing it. The Next and Previous steps use `aria-disabled`, not
  `disabled`, so reaching the end of the Queue does not drop keyboard focus to
  the page.
- **Queue neighbours resolve by position.** The Next and Previous cards read
  `queue[activeIndex ± 1]` with the row's own `contentSnapshot` first, so a Queue
  holding the same verse twice still names its neighbour, and custom content
  survives a reload. Queue entry ids carry a counter, so two adds in one
  millisecond cannot collide.
- **A stored Queue session is trusted only if it is consistent.** On load, mode
  `playlist` is kept only when `queue[activeIndex]` is the selected content;
  otherwise the arrows follow the Library, anchored at the selection (a v5
  session with a stale browse anchor used to jump the hall to an unrelated
  slide on the first Next). Live and selection are untouched.
- **Emptying the Queue anchors the Library at what is on air.** When the last
  row goes while the arrows follow the Queue and something is on air, the
  selection and the Library anchor move to the on-air slide, so Next and
  Previous count from what the room shows and never from an older Library pick
  (which made Next carry the hall backwards). With nothing on air the last
  Library pick stays. Nothing changes in the room until the operator steps or
  presents. An item that is not in a sequence (a notice) has no neighbours, so
  the arrows then do nothing rather than going somewhere else.
- **The status says when the hall already shows the selection.** A Queue row
  and the status use the live pointer. If the hall shows the selected slide
  through the other list entry, the status reads "Already on air from a Queue
  row" (or "the Library") instead of "Not on air".
- **A first row that never loads is reported.** After five seconds Start says the
  first slide could not be loaded and to remove row 1; it recovers if the slide
  arrives.
- **Start stays near the hall below 1280px.** A compact bar under the stage
  holds the row count, a short reason and Start, at a fixed height so no stage
  slot moves. At 1280px and wider the Queue is beside the stage and the bar is
  hidden.
- **The on-air action in the Announcements form is apart from Add to Queue and
  never moves after typing.** The tools column no longer scrolls smoothly, which
  had animated focus scrolling for about 300ms after typing. Present now sits
  below the fields; Add to Queue stays beside the text label.
- **Countdown previews never read longer than the timer.** The preview clock is
  set when the output frame mounts, so a timer started later could read a few
  seconds above its set time for up to a second. The display now clamps to the
  timer's duration. A selected, not yet started timer still previews as an empty
  bar, because the render contract returns no countdown block for an idle
  timer; showing it needs a renderer change and is left for a follow-up.
- **Returning to the Library is a pick, not a switch.** The old header
  **Return** button (shown after a temporary slide) is gone. The preview strip
  shows the list the arrows follow, so with the Queue followed the strip shows
  the Queue; the operator returns to the Library by picking a Library slide or
  a search result. Next after a temporary slide continues from the last Library
  position, as the arrow keys already did. Tradeoff: until slice 5 puts the
  Library list beside the Queue, there is no always-visible Library slide list.
- **The Queue vocabulary replaces "playlist" in operator copy.** Panel title,
  the search result **Add** button title, the shortcut list, the deck and
  custom text buttons and messages, the follow room hint and the help menu.
  The refusal for sets the output cannot load (#182) is unchanged except for
  that word. Internal names (`playlist` mode, `PlaylistEntry` helpers) are
  untouched until slice 11.
- **Adding to the Queue no longer scrolls the page.** The old reveal used
  `scrollIntoView`, which also scrolls every ancestor and so moves the stage at
  widths where the page scrolls. The new reveal only resets the right column's
  own scroll, and does nothing where the column is not a scroll container.
  Tradeoff: below 1280px the Queue can be below the fold when a row is added; the
  Queue's own count and the search popover closing are the only feedback there.
- **No reorder control exists on `main`, and none is added.** The pure
  `moveQueueEntry` stays; a Move up and Move down pair is a separate small slice.
- **The `presentation_mode_changed` analytics event is no longer sent.** Nothing
  toggles a mode any more. The event name and its helper stay until slice 11
  removes them with the other dead code.
- **Deploy.** Reload every console and `/output` window after this deploy. The
  persisted session is unchanged, so an open window from the previous build keeps
  working against the same storage, but it still shows the toggle and writes
  `set-mode` results, which the new build reads as any other stored mode.

### Slice 9 decisions (#235)

Slice 9 adds the Recitations tab, opens the deck builder from a New set button in the Library
header and deletes the Tools panel. The custom text panel had already moved into the Notices tab
(slice 7), so slice 9 adds no second place to write a notice. What it decided beyond D1 to D8:

- **Recitations is a registry tab and the last one (Alt+5).** It browses a new shape, `recitations`: a
  set picker (like the Quran's surah picker) and the picked set's slides, each with its text.
  Picking a set only changes the list; a selection that moves from outside takes the list to
  its set. Created slides belong to it by id (`deck:...:slide:NN` for local sets, a uuid for
  cloud sets, so the rule is the `:slide:NN` ending), which extends the remembered-tab and
  tab-owns-selection logic. It is last so no existing tab loses its Alt+digit: Quran, Hadith, Duas
  and Notices keep Alt+1 to Alt+4 and Recitations is Alt+5. Next and
  Previous inside a set use the existing sequence neighbours and stop at the end of the set;
  they never jump to another set.
- **The tab lists the cloud sets and the sets in this browser's local library.** The output
  reads only the local library, and nothing in the operator console writes to it, so a console
  that listed cloud sets alone could never show a set that can be presented. The union (cloud
  first on a repeated id) is what the output can and cannot load, side by side. Tradeoff: two
  sources feed one list until the #182 follow-up decides how a saved set reaches the output.
- **#182 holds at every way in, in the session layer.** The builder still refuses Present and
  Add all for a set the output cannot load. New: no session action can move live onto a slide the
  output cannot show. `applyPresenterSessionAction` takes a guard, and one check after the action
  (`refuseBlockedLive`) keeps live and blanking as they were when present, present-selection,
  start-queue, step, a fetched step or a queue pick would land on blocked content; only the
  selection moves, so the status card shows the reason for the slide the operator landed on. A
  blocked first row also turns Start off ("Row 1 cannot go on air"). The one-line reason fits the
  phone-width status card ("The output cannot load this set. Preview only."), with the full reason
  in a note above the slides in the tab. Present and Add on a search result of such a set only
  select it. Tradeoff: until the output can load cloud sets, a cloud-only set is listed and
  previewable but not presentable, and the tab says why instead of hiding it.
- **"Cannot show" is about the words, not just the id.** The output holds its own stored copy.
  A slide is blocked when it is missing there, and also when its words differ from the stored copy
  (a set opened for editing, changed and not saved), with its own reason ("The output holds different
  text. Preview only." and "...the text here differs from the copy the output holds"). Ids and
  timestamps are not words, so a set parsed again from its editing text is not an edit. Religious text
  therefore never differs between console and hall. The check is cached per local-library change
  (`useDeckOutputGuard`), not recomputed on every render, and the local library hook follows storage
  events so a change in another window lifts or sets the block. In both windows the hook only adds
  sets: what a window already loaded stays as loaded until reload, so a set removed or rewritten
  elsewhere never empties or changes the hall mid-service, and never makes a set vanish from the
  console's list; the console keeps listing it and the check says it can no longer go on air.
- **Edit, and what is and is not persisted.** Slides name their set `deck:<id>`, while a cloud set's
  own id is the bare uuid, so Edit matches both through one helper (`findDeckOfSet`). Nothing in
  the console writes the local library and the cloud save rebases a non-uuid id to a new one, so a
  set that only this browser holds cannot be updated in place. Its editor says that, and Save is
  named **Save copy to cloud**: signed in it stores the edited text as a new cloud set (the builder
  then adopts the new id, so a second save updates that copy and never makes another), signed out it
  is refused with the reason. This browser's own copy never changes. Sets made in the console are
  cloud-only, so they list and preview but stay blocked until the #182 follow-up lets the output
  load them; only a set already in the output's local storage presents.
- **New set sits in the Recitations tab's header row and opens in place of the list; there is no New text.** The row (title and button) shows only on that tab, so the other tabs keep the height they had; it stays while an editor is open.
  Notices live in the Notices tab (slice 7), so a header button for custom text would have been a
  second editor for the same drafts and templates. The panel is the existing `DeckBuilderPanel`,
  not rewritten. Edit, beside
  the set picker, opens the picked set in the same builder through one additive prop,
  `initialDeck`, which does what Load does in Saved sets. Why in place and not a modal: the
  status row, the stage and the Queue stay visible and usable while someone pastes a set
  mid-majlis, and nothing moves. Tradeoff: the editor has the Library's width and height (the
  old Tools panel's), and the list is hidden while it is open. A modal would have hidden the
  on-air card.
- **The editors are non-modal dialogs with their own focus rules.** Opening moves focus to
  **Library** (Back) without scrolling; Back and Esc close, and focus returns to the control
  that opened it, or to the active Library tab when that control is gone or not drawn (the Edit
  button of a tab just left); the header buttons toggle and never take focus from where the pointer
  is. Bare keys still run from outside the editor (arrows, B, Enter on the stage) and are ignored in
  its fields, as for any dialog. Alt+digit and a bare digit pressed outside the fields leave the
  editor and keep the draft: Alt+digit goes to the tab it names and returns focus as Esc does, a
  digit starts the Quran search, so focus is in the search box. In a field both are left to typing.
- **Nothing clears silently.** Every editor the operator opens stays mounted while hidden, one
  per set (`New set`, and each `Edit`), so closing, switching tab or pressing Esc never drops a draft.
  The only clearing is each panel's own Clear button.
- **No Tools panel and no table of contents.** Only Recitations was left in it, Announcements
  having moved to the Notices tab in slice 7. Display and the Queue were already in the right column (#230, #234). Display keeps
  that home: beside the stage from 1280px, where its column scrolls on its own and the stage never
  moves, and under the stage below that, where the page scrolls as slice 4 decided. Moving
  it into a drawer was rejected as a new surface for a control the operator uses mid-service.
  Tradeoff: at 1024px Display is a page scroll away, with the Start bar and the stage controls
  staying at the top.
- **One search fix.** The app's local search added every custom and created item to a tab whose
  profile allowed local content, without the profile's kind filter. It now applies the filter, so the
  Recitations tab never lists custom text. The Hadith tab was unaffected because it searches no local content.
- **`scrollIntoView` is gone from the set builder's status message.** It scrolled every ancestor,
  which moves the stage when the page scrolls. A small helper (`revealWithinScroller`) scrolls only
  the nearest scrolling ancestor.
- **Deploy.** Reload every console and `/output` window after this deploy. The persisted session
  and the storage keys are unchanged; the remembered Library tab id only gains `recitations`.

Deferred: deleting a saved set (the hook has `deleteDeck`, no control ever used it); a per-set
"Present first slide" button; the single-monitor stage (slice 10); the #182 follow-up that lets
the output load a set.

## What shipped

Slices 1 to 9 and 11 are on `main`. What the console is now, in the words an
operator would use:

- **Three columns.** Library (left), stage (centre), Queue and Display (right). The
  stage is a fixed set of slots and never moves: status row (On air, Selected), a
  16:9 preview, the action row (Previous, Blank, Present, Next) and the 56px
  text-size warning slot.
- **Library tabs, in this order:** Quran (`Alt+1`), Hadith (`Alt+2`), Duas
  (`Alt+3`), Notices (`Alt+4`), Recitations (`Alt+5`). The strip wraps to two rows
  where five tabs do not fit, so no tab is ever cut off. A tab only changes what
  the list shows.
- **Notices owns notices and timers.** The notice editor (text, alert, note, timer,
  salaat countdown), the Quick starts and the saved notices are the Notices tab.
  There is no Announcements tool and no second editor. Recitations lists created
  sets and opens the set builder from **New set** in its own header.
- **The Tools panel is retired,** with its table of contents and the collapsed
  toggle. The More tab, the Return button, the Browse/Playlist toggle and the
  preview strip are gone too. Their replacements are in the parity table below.
- **Keys.** `Alt+1` to `Alt+5` switch tabs, a bare digit starts a Quran search,
  `Enter` presents the selection (or the highlighted search result), `B` blanks,
  `F` opens the output, and the arrows step along the list the last pick came
  from (the Library or the Queue). The Queue's **Start** selects and presents row
  one.
- **Still open:** slice 10 (the single-monitor stage, #236, waiting on #206);
  reading a failed corpus fetch apart from a missing item (#247); a collection and
  work picker for Hadith and Duas (needs a listing call); deleting a saved set;
  the #182 follow-up that lets the output load a set made in the console; the
  `mode` field and `PlaylistEntry` names, which keep the old vocabulary because
  renaming them needs a persisted-session version bump for no behaviour change.

Cleanup in #237 (slice 11): the `presentation_mode_changed` event and its helper
(nothing sends it since the toggle went, see slice 8), two unused QA helpers, and
the stale `pnpm mock-run:display-stability` script (it still asked for the Display
toggle, a Return button, a Slide text summary, text-fit controls that no longer
exist, and a Readable button that was a substring match on the text size steppers).
Every file-length cap already matched its file when the cleanup ran, because each
slice set its own. The decomposition plan was re-planned (see "Order against #203").

## Parity inventory

Every control in the old console has a home. Anything not listed here is a gap found in
review and gets added to this table. The status column says where it landed.

| Today                                          | After                                                                            | Landed     |
| ---------------------------------------------- | -------------------------------------------------------------------------------- | ---------- |
| Search with filter menu                        | Library search scoped to the tab (filter menu retired)                           | #231, #232 |
| Tools: Playlist                                | Queue, right column                                                              | #234       |
| Tools: Display                                 | Display, right column, same panel                                                | #230       |
| Tools: Recitations (decks)                     | Recitations tab (list, Present, Edit) and New set in the Recitations header      | #235       |
| Recitations: Load sample, Title, Type, Details | New set editor, same panel                                                       | #235       |
| Recitations: Saved sets (Load)                 | Edit beside the set picker, and still in the New set editor                      | #235       |
| Recitations: Present, Add all, Save set, Clear | New set editor, same panel, #182 refusal unchanged                               | #235       |
| Tools: Announcements and custom text           | Notices tab: the editor, quick starts and saved notices (slice 7)                | #233       |
| Custom text: Present now, Add to Queue, Save   | Notices tab, same panel                                                          | #233       |
| Custom text: timers and salaat countdowns      | Notices tab, Timer mode, same panel                                              | #233       |
| Tools: table of contents (two icons)           | Retired: Recitations has a tab and a New set button, notices a tab               | #235       |
| Tools: collapsed toggle below 1024px           | Retired: the tabs and the New set button are always visible                      | #235       |
| Preview strip with paging                      | Library slide list: whole surah for the Quran; windowing for sparse sources (D6) | #231, #232 |
| Chorus and Back buttons on the strip rail      | Row under the stage, shown when they apply                                       | #231       |
| Previous / Next cards                          | Action row, same neighbour text                                                  | #230       |
| Header (account, feedback, theme, help)        | Unchanged                                                                        | n/a        |
| Header Present, follow room, mode toggle       | Output and follow room unchanged; mode toggle removed (D7)                       | #230, #234 |
| Header Return after a temporary slide          | Pick a Library slide or a search result (slice 8)                                | #234       |
| Text size and language shortcuts               | Unchanged                                                                        | n/a        |
| #217 fit warning                               | Fixed slot under the action row                                                  | #230       |

Controls with no home: none. One gap is not new and stays open: no control ever deleted a saved
set (`deleteDeck` exists in the hook), so retiring Tools removed nothing.

## Order against #203

`presenter-app-decomposition.md` (#203) splits `presenter-app.tsx` into 21
no-behaviour-change PRs. The redesign rewrites the same JSX and deletes much of
the code those slices would move, so doing both at once means moving code only to
delete it, and constant merge conflicts. Decision: **the redesign goes first and
#203 is re-planned after it.**

- Slices of #203 that move code the redesign deletes are dropped: 2, 3, 4
  (preview navigation, strip, panel), 11, 12 and 14 (playlist, tools shell,
  section chrome), 16 and 17 (search), and the layout parts of 15 and 21.
- Slices for code the redesign keeps stay valid and independent: 1, 19, 20
  (follow room), 5 to 10 (template, background and display settings) and 13
  (help). They can run in parallel with this plan if they do not touch the
  columns a redesign slice is editing.
- Slice 11 (cleanup, #237) amended the decomposition plan to match it:
  `presenter-app-decomposition.md` now lists the 12 slices left (1, 5 to 10, 13,
  15, 19 to 21), measured on the file after #249 (2,634 counted lines).

## Seams

One high seam for behaviour, one for state, both existing:

1. **Browser flows with agent-browser** (`dual-monitor`, `quick-present`,
   `long-text-fit`, `obs-crop`, plus one new `blank-and-present` flow). The
   console is driven by keys and clicks and `/output` is inspected, which is how
   an operator experiences it. `quick-present` is a stub today and is scripted in
   slice 1 so every later slice has a baseline.
2. **Pure session functions** in the presenter state module (`select`,
   `present`, `step`, `blank`, persistence migration). Table-driven unit tests,
   as `presenter-state.test.ts` does today. Every live-safety rule in D2 is a
   test here first.

No new test framework or seam. Component tests stay `renderToStaticMarkup`
smoke tests as elsewhere. Adding `@testing-library/react` and `jsdom` is
decided in #203, not here.

A good test checks what the operator or the hall sees: which slide `/output`
shows after a key sequence, and that a selection never reaches `/output`. It
does not check component structure or which hook ran.

## Slices

One PR per row. Each leaves `main` green with every control reachable. Each
runs `pnpm verify`, runs the `flow-tester` for UI changes, and states whether
the operator help menu needed a change.

| #   | Slice                                                                                                                                        | Blocked by | Landed                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------- |
| 1   | Script the `quick-present` flow against the current console (baseline, no product change)                                                    | none       | #227                       |
| 2   | Session live pointer (D2): output, follow room and look resolution read live; live follows selection in the current UI                       | none       | #228                       |
| 3   | Explicit Blank on the current console: `B`, a button, a visible "On air: Blank", output shows background                                     | 2          | #229                       |
| 4   | New console shell: three-column layout, status row, stage, action row with select, present and step; old search and tools stay left          | 1, 2, 3    | #230                       |
| 5   | Library, Quran tab: slide list with on-air dot, whole-surah list, scoped search, `Enter` presents; replaces the old search and preview strip | 4          | #231                       |
| 6   | Tab registry and Hadith tab, `Alt+1`-`Alt+9` (D4)                                                                                            | 5          | #232                       |
| 7   | Duas and Notices tabs, with notice entry                                                                                                     | 6          | #233                       |
| 8   | Queue panel in the right column, add from Library, "Start", arrows follow the last pick, mode toggle removed (D7)                            | 4          | #234                       |
| 9   | Recitations tab, and the deck builder opened from the Recitations tab; old Tools panel deleted                                               | 6, 8       | #235                       |
| 10  | Single-monitor stage: on-page output region, crop outline, "Selected, not on air" bar                                                        | 4, #206    | #236 (open, waits on #206) |
| 11  | Cleanup: delete dead code, lower the file cap, amend the decomposition plan and the QA table                                                 | 5 to 9     | #237                       |

Slices 5 and 8 could run in parallel once 4 landed, and 6 and 7 followed 5. Slice 10 can
run any time after #206 is decided. All slices were agent-startable.

## Flows per slice

| Slice | Flows that must stay green                                                                         |
| ----- | -------------------------------------------------------------------------------------------------- |
| 1     | `quick-present` scripted, plus `dual-monitor`                                                      |
| 2     | `dual-monitor`, `refresh-recovery` (hand), `pnpm mock-run:display-stability`, follow room mock run |
| 3     | `blank-and-present` (new, scripted here), `dual-monitor`, `long-text-fit`                          |
| 4     | `dual-monitor`, `quick-present`                                                                    |
| 5     | `quick-present`, `long-text-fit`                                                                   |
| 6, 7  | `hadith-dua`, `announcements`                                                                      |
| 8     | `quick-present`, `dual-monitor`                                                                    |
| 9     | `announcements`, `hadith-dua`                                                                      |
| 10    | `obs-crop`, `lower-third-asl`                                                                      |
| 11    | all scripted flows, and every hand flow once                                                       |

`dual-monitor` has a known cold-start flake (step 2). Rerun once and say so.

## Risks

- **Live pointer regressions (slice 2).** A reader that still uses the selection
  would put an unpresented slide on air. Mitigation: a grep for every reader of
  active content in the slice, tests that select without presenting, and the
  display-stability mock run.
- **Deploy skew on the persisted session.** A console or `/output` window that
  is already open keeps running the build it loaded. If a deploy bumps the
  persisted-session version, that window cannot read the new writes and drops to
  the default session (Al-Fatihah on air) until it is refreshed; the version
  check in this build only protects against future bumps. Reload all console and
  `/output` windows before a service after a persisted-session version bump,
  and refresh `/output` right after deploying one. The blank slice (#229) adds
  `blanked` without a version bump, so it skews the same way: an `/output` tab on
  the previous build ignores `blanked` and keeps showing text while the console
  says "On air: Blank". Reload every console and `/output` window after this
  deploy, before the service, and check `/output` goes black. Because the follow
  room carries blank as a flagged item, a device on the previous build also keeps
  the old slide until it reloads.
- **Follow room.** Audience devices must see what is on air, not the selection.
  Slice 2 changes the publish source and runs the follow room mock run.
- **Silent clipping in the stage.** The prototype found flex squashing a 4:3
  region on short windows. Slice 4 keeps the region `shrink-0` and tests at
  1440x900 and 1280x720.
- **A half-redesigned console on `main`.** Between slices 4 and 9 the layout was
  new and the left column partly old. Every slice kept every control reachable.
  Closed with #235.
- **No operator has used it.** Nothing gates on #201, so the risk is rework.
  Run the session right after slice 5 and let it reshape slices 6 to 9.
- **Content scale.** Only ten surahs were tested in the prototype. Slice 5 was checked
  against the full corpus (every surah, Al-Baqarah's 286 verses included).

## Open questions

1. `Enter` in search presents (D3). Confirm with the JCC operator.
2. Arrows follow where you last picked, with no Browse/Playlist toggle (D7).
3. Do operators use line spacing, font style, Full-Left or ASL layouts (#191 Q3)?
   Display stays the existing panel, so nothing is dropped, but it affects what
   is shown by default.
4. Any 4:3 outputs (#191 Q5)? It affects whether the stage's live thumbnail fits
   at 900px height.
5. Where do saved playlists and announcements go when they arrive (prototype
   Q6)? The model (named sets of slides behind an adapter) keeps the door open.

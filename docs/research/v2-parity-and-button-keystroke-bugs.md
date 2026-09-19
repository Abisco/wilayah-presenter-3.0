# Research: v2 (wilayahpresenter.com) parity and reported button/keystroke bugs

- Ticket: [#176](https://github.com/Abisco/wilayah-presenter-3.0/issues/176) (child of map [#172](https://github.com/Abisco/wilayah-presenter-3.0/issues/172))
- Location note: this repo's `docs/` tree has no existing `docs/research/` convention (only `docs/plans/`, `docs/architecture.md`, `docs/testing-guide.md`, etc. at the root). I created `docs/research/` for this file since none of the existing top-level docs fit a dated investigative note.
- Method: v2 was inspected by fetching its live Next.js client bundles (`https://wilayahpresenter.com/_next/static/chunks/...`) and reading the unminified logic directly, then confirmed by dispatching a real `KeyboardEvent` against the live page via a headless browser session and observing the DOM change. v3 was inspected by reading source in this repo and its git history.

## A. Live v2 vs v3 parity comparison

### v2's real keyboard shortcuts (confirmed from source + live test)

v2 (`wilayahpresenter.com`) is a Next.js SPA (`/`, `/_error`, `/presenter` are its only routes; build id `MYMI7XKL_gVsqdRzAvNug`). It ships a visible in-app "Keyboard Shortcuts" help panel, but that panel is **incomplete** — it documents 7 shortcuts while the bundle actually wires 8, missing the two most operator-critical ones (Next/Previous).

The real bindings live in `pages/_app` (chunk `_app-26c5f0de88db83b3.js`), which bundles a `react-hotkeys-hook`-style library (`useHotkeys`/registerHotkey pair, exported as `NL`/`y1` from module `6977`), and the registration call site sits in module `4739` (loaded from `662-11e84619dbe0c859.js`):

```js
(0,s.y1)("alt+q",()=>e("arabic",2),{scopes:"general"},[e]),
(0,s.y1)("alt+w",()=>e("arabic",-2),{scopes:"general"},[e]),
(0,s.y1)("alt+e",()=>e("translation",2),{scopes:"general"},[e]),
(0,s.y1)("alt+r",()=>e("translation",-2),{scopes:"general"},[e]),
(0,s.y1)("right",()=>{if(t.mode===r.tu.Default)o(1);
  else if(t.mode===r.tu.Playlist){let e=u();e&&c(e)}},{scopes:"general"},[o,c,u,t.mode]),
(0,s.y1)("left",()=>{if(t.mode===r.tu.Default)o(-1);
  else if(t.mode===r.tu.Playlist){let e=d();e&&c(e)}},{scopes:"general"},[o,c,d,t.mode]),
(0,s.y1)("shift+q",()=>l({showArabic:!t.showArabic}),{scopes:"general"},...),
(0,s.y1)("shift+e",()=>l({showTranslation:!t.showTranslation}),{scopes:"general"},...)
```
(source: `https://wilayahpresenter.com/_next/static/chunks/662-11e84619dbe0c859.js`, module `4739`, fetched 2026-09-19)

So v2's actual full shortcut set is:

| Key | v2 behavior | Documented in v2's own help panel? |
|---|---|---|
| `ArrowRight` | Next verse (Default mode) / next playlist item (Playlist mode) | **No** — undocumented |
| `ArrowLeft` | Previous verse (Default mode) / previous playlist item (Playlist mode) | **No** — undocumented |
| `Shift+Q` | Toggle Arabic | Yes |
| `Shift+E` | Toggle English/translation | Yes |
| `Alt+Q` | Increase **Arabic font size** by 2pt | Yes |
| `Alt+W` | Decrease **Arabic font size** by 2pt | Yes |
| `Alt+E` | Increase **translation font size** by 2pt | Yes |
| `Alt+R` | Decrease **translation font size** by 2pt | Yes |
| any single alphanumeric key (no modifier), while focus isn't in an input | Auto-focuses the surah/verse search combobox | Documented obliquely as "Pull up verse: 114+Enter+1+Enter" |

I confirmed the Arabic toggle is real and live by dispatching `new KeyboardEvent('keydown', {key:'Q', code:'KeyQ', shiftKey:true})` against the live page and observing the Arabic-script text disappear from `document.body.innerText` while the English translation stayed — this rules out the shortcut hints being decorative-only (an earlier, incomplete static grep pass had missed the `_app.js` chunk and wrongly suggested the shortcuts weren't wired).

v2 also has an explicit **Default vs Playlist** mode (`n.tu.Default` / `n.tu.Playlist`, rendered as two different side panels and changing what Left/Right do), plus a "Present now" button (push the currently-staged verse live) separate from just changing the staged verse — staging (`ArrowLeft`/`ArrowRight`, or typing a reference) and "going live" are two distinct steps in Default mode.

### v3's shortcuts (`apps/web/src/areas/presenter/services/presenter-hotkeys.ts`)

```
Search:      0-9            -> focus reference search
Navigation:  ArrowLeft/Right -> previous / next
             F               -> open output window
Display:     Shift+Q / Shift+E -> toggle Arabic / toggle translation
Text fit:    Alt+Q / Alt+W   -> source-balance-up / source-balance-down
             Alt+E / Alt+R   -> text-amount-up / text-amount-down
```
All of this is declared in `presenterHotkeyHelpGroups` and dispatched by `getPresenterHotkeyAction`/`applyPresenterHotkeyAction` (`apps/web/src/areas/presenter/services/presenter-hotkeys.ts:41-193`), wired to the DOM via a single `window.addEventListener('keydown', ...)` in `apps/web/src/areas/presenter/hooks/use-presenter-hotkeys.ts:18-64`. `docs/testing-guide.md` only references "keyboard navigation" and "broken hotkeys" as smoke-test line items (lines 37, 66) — it does not enumerate the actual key bindings, so it can't be used to detect drift from this comparison; the hotkey behavior itself is unit-tested in `apps/web/src/areas/presenter/services/presenter-hotkeys.test.ts`.

### Concrete parity findings

1. **Arrow keys, Shift+Q, Shift+E are at full parity.** Same keys, same semantics (next/previous, toggle Arabic, toggle translation) in both apps. Operators moving from v2 to v3 should find these unsurprising. v3 additionally *documents* Next/Previous in its help panel, which v2 does not — v3 is more discoverable here, not less.

2. **Alt+Q/W/E/R is a same-key, different-meaning trap.** This is the one clear, concrete parity gap likely to read as "confusing" to a v2-trained operator:
   - In v2, `Alt+Q`/`Alt+W` change **Arabic font size**, and `Alt+E`/`Alt+R` change **translation font size** — two independent per-language size dials.
   - In v3, `Alt+Q`/`Alt+W` change `sourceTextSharePercent` — the **layout balance** between the Arabic and translation panes (`presenter-hotkeys.ts:150-165`) — and `Alt+E`/`Alt+R` change `textFillPercent`, an overall auto-fit **text amount**, not a per-language font size (`presenter-hotkeys.ts:166-181`).
   - An operator who has muscle memory of "Alt+Q makes the Arabic text bigger" from v2 will press the identical key in v3 during a live Quran recitation and get a *layout ratio shift* instead — a different, less predictable-feeling effect for the same keypress. This is the single most plausible "confusing compared to v2" finding from this comparison, though it is a design/semantics gap rather than a bug.

3. **v2's own shortcuts panel under-documents its shortcuts** (omits Arrow-key next/previous entirely), so an operator relying on v2's in-app help would not have learned Arrow-key navigation from v2 itself — they'd have had to discover it by accident or from someone else. This slightly undercuts the idea that arrow-key next/previous itself is a source of confusion moving to v3; if anything v3's help panel is more complete for this specific action.

4. **v2 auto-focuses search on *any* single alphanumeric keypress; v3 only on digits 0-9** (`getPresenterHotkeyAction`, `presenter-hotkeys.ts:133-135` vs v2's `e.key.match(/^[0-9a-z]+$/)` check in module `4739`/chunk `662`). An operator used to v2 typing a letter to jump into search (e.g. typing part of a surah name) would find that keystroke silently swallowed or ignored in v3 (letters are reserved for the Alt/Shift modifier combos above; bare letters do nothing except `f`). This is a real, minor parity gap but the "Pull up verse" flow in v2 is itself number-driven (`114+Enter+1+Enter`), so this is unlikely to be the dominant source of confusion.

5. **Both apps share the same Browse/Playlist duality** — v2's `Default`/`Playlist` modes gate Left/Right between "step through the source sequentially" and "step through playlist items," exactly mirroring v3's `source-browse`/`playlist` modes gating `goToNextPresenterItem`/`goToPreviousPresenterItem` (`apps/web/src/areas/presenter/services/presenter-state.ts:64-346`). No gap here — the navigation *model* is at parity; only the Alt-key semantics (#2) and search-focus trigger (#4) diverge.

6. I could not find any v2 equivalent of v3's `F` (open output window) shortcut in the client bundle — v2's output window (`/presenter` route) appears to be opened by other means (not investigated further; out of scope once no shortcut collision was found).

**Honesty check**: v2 is a built, minified Next.js SPA with no public source repo I could find. Everything above is derived from reading its shipped JS bundles (function/variable names are minifier-generated, e.g. `o`/`c`/`u`/`d`/`e`/`l`/`t` above) plus one live behavioral test (Shift+Q). I'm confident in the *bindings and their target actions* because the code paths are short and unambiguous, but I did not exhaustively test every binding live (only Shift+Q was dispatched against the live page) — Alt+Q/W/E/R and Arrow-key behavior are inferred from static reading of the same module, not independently live-verified.

## B. Git archaeology: the button/keystroke bug pattern in presenter-app.tsx / use-presenter-session.ts

Commit history touching the three files in question (`git log --oneline -- apps/web/src/areas/presenter/presenter-app.tsx apps/web/src/areas/presenter/hooks/use-presenter-session.ts apps/web/src/areas/presenter/services/presenter-hotkeys.ts`), filtered to the "fix"/"stabilize" cluster the architecture review flagged, all sit in a tight **4-day window, 2026-06-25 through 2026-06-28** (today is 2026-09-19, so roughly 12 weeks before this ticket was opened):

| Date | SHA | Subject | Files touched |
|---|---|---|---|
| 06-25 | `f65d35f` | fix(presenter): debounce arabic search input | presenter-app.tsx |
| 06-26 | `58e9afb` | fix(presenter): restore preview-strip slide selection | presenter-app.tsx |
| 06-26 | `72e3c9b` | fix(presenter): hydrate source browse passages | presenter-app.tsx, use-presenter-session.ts |
| 06-27 | `641b518` | fix(presenter): clamp Arabic preview text | presenter-app.tsx |
| 06-27 | `1d1e0df` | fix(presenter): stabilize output transitions | presenter-app.tsx, use-presenter-session.ts |
| 06-27 | `3df6653` | fix(presenter): show original text in previews | presenter-app.tsx |
| 06-27 | `3d90378` | fix(presenter): add output background color presets | presenter-app.tsx |
| 06-28 | `24c5a78` | fix(presenter): add readable operator preview | presenter-app.tsx |
| 06-28 | `e49d7c8` | fix(presenter): expose readable preview on mobile | presenter-app.tsx |
| 06-28 | `ca38750` | fix(presenter): stabilize display controls | presenter-app.tsx, presenter-hotkeys.ts |
| 06-28 | `0467ab3` | fix(presenter): stabilize output language mode control | presenter-app.tsx |

### Cataloged bug patterns (read via `git show <sha>`)

**1. Pointer-capture-before-drag-detected — a real "button doesn't respond to click" bug.**
`58e9afb` ("restore preview-strip slide selection"). Before the fix, `handleStripPointerDown` called `event.currentTarget.setPointerCapture(event.pointerId)` unconditionally on every pointerdown in the preview-strip drag-to-scroll handler. That meant a plain click/tap on a preview thumbnail (no drag intended) still had its pointer captured by the scroll-drag gesture handler, which could swallow or misroute the subsequent click meant to select that slide. The fix moves `setPointerCapture` to fire only once `dragState.isDragging` is confirmed true (inside `handleStripPointerMove`, gated by a distance threshold), so a simple click no longer gets hijacked by the drag machinery. **Category: event-handler-ordering / pointer-capture misuse.** This is close kin to "clicking a button in the app does nothing," which matches the reported bug category directly.

**2. Toggle guard missing — Shift+Q/Shift+E could blank the entire output.**
`ca38750` ("stabilize display controls"), `presenter-hotkeys.ts`. Before the fix, `toggle-arabic` simply flipped `showArabic` and `toggle-translation` simply flipped `showTranslation`, independently, with no cross-check. If an operator had already turned one language off and then toggled the other off too (e.g., two Shift+Q/Shift+E presses, or the on-screen button equivalents, in either order), both `showArabic` and `showTranslation` could end up `false` simultaneously — a fully blank live output with no visible cause. The fix (`getLanguageVisibilityTogglePatch`, `presenter-hotkeys.ts:195-215`) forces the *other* language back on whenever a toggle would otherwise leave both off. This same commit also adds `presenter-display-stability-smoke.mjs`, a 432-line manual smoke-test script dedicated to display-control stability — the team judged this class of bug serious enough to need a standing rehearsal script, not just a unit test. **Category: missing state invariant — this is a keystroke bug in the exact key combo (Shift+Q/Shift+E) this ticket calls out, and it is the strongest direct match to "bugs with buttons and keystrokes" found in this archaeology.**

**3. Async race in Next/Previous navigation, introduced by one fix and only resolved by a later one.**
`72e3c9b` ("hydrate source browse passages", 06-26) added asynchronous on-demand fetching so that stepping past the edge of the locally-loaded content window would still find the next/previous passage. Its `navigateSourceBrowse` resolved the adjacent content id *asynchronously*, then updated state inside a `.then()`, gated by comparing `current.browseContentId === startingContentId` to avoid clobbering a newer navigation — a stale-closure guard, not true cancellation. This makes Next/Previous inherently laggy (state only updates after a network/async round-trip) and, under rapid double-presses, the second press's async resolution could be silently dropped if the guard's captured `startingContentId` no longer matched by the time it resolved.
`1d1e0df` ("stabilize output transitions", 06-27, next day) rewrote this: `next`/`previous` now call `goToNextPresenterItem`/`goToPreviousPresenterItem` **synchronously** against a `navigationContentLibrary` memo that already includes any previously-hydrated items, while background hydration (`requestSparseSourceBrowseHydration`) runs decoupled, only updating state later if the operator is still sitting on the same item once the fetch resolves. **Category: stale-closure / race condition, self-inflicted by an adjacent fix the day before** — direct evidence that this specific file has, at least once, fixed one bug in Next/Previous by introducing a second, related bug in Next/Previous, in the very hotkey-and-button-driven action (Next/Previous) most central to this ticket.

**4. Unthrottled search-as-you-type causing flicker/possible stale-result flashes.**
`f65d35f` ("debounce arabic search input", 06-25). Before the fix, every keystroke in the reference search box fired an immediate `contentLibrary.searchContent(...)` call; the only guard against out-of-order results was an `active` boolean checked on unmount, which does not protect against a slower earlier request resolving after a faster later one within the same mount. The fix adds a 220ms debounce and a `haveSameSearchResults` check to avoid replacing the result array (and re-rendering) unless it actually changed. **Category: missing debounce / partial race guard** — not a hotkey per se, but a keystroke-driven interaction (typing into search) that could visibly flicker or show transiently wrong results.

**5. CSS overflow/clamping, not a logic bug.**
`641b518` ("clamp Arabic preview text") is a pure Tailwind class change (`min-w-0`, `overflow-hidden`, `truncate` additions) to stop Arabic preview text overflowing its container in the preview-strip step buttons. **Category: presentation/rendering, not an event-handling or state bug** — included for completeness since the ticket names it explicitly, but it does not support the "buttons/keystrokes" hypothesis on its own; it's a visual-clarity bug adjacent to the same UI surface.

**6. Meta-pattern: "stabilize" commits are mostly extractions out of the untested monolith.**
`0467ab3` ("stabilize output language mode control") removes a ~100-line `DisplayLanguageControls` component and its helper functions from `presenter-app.tsx` verbatim and relocates them into a new, separately tested file (`components/display-language-controls.tsx` + `components/display-language-control-state.ts` + `display-language-controls.test.tsx`, 47 new test lines). The extracted logic is byte-for-byte identical — no behavior changed, only the file boundary and the presence of tests. `ca38750` does the same for `text-fit-control-state.ts`/`text-fit-controls.test.tsx`. This is a recurring engineering pattern visible across the whole commit cluster: **the team's own de facto remediation strategy for presenter-app.tsx instability has been "pull the risky piece out into something small and testable."** That both files remain the two largest, highest-churn, zero-test files in the repo despite this pattern being applied repeatedly around their edges is itself evidence the core (the 4,478-line `presenter-app.tsx` orchestration layer and the 612-line `use-presenter-session.ts` state hook) has not yet received the same treatment.

### Supporting fact: presenter-hotkeys.ts is tested; presenter-app.tsx and use-presenter-session.ts are not

`apps/web/src/areas/presenter/services/presenter-hotkeys.test.ts` exists and covers the hotkey-to-action mapping and the toggle-guard logic from finding #2. There is no `presenter-app.test.tsx` and no `use-presenter-session.test.ts` anywhere in the repo (confirmed via `find apps/web/src/areas/presenter -iname "*.test.*"`, 29 test files found, none matching either name). So the one file in this trio that *is* tested is also the one where the toggle-guard regression (#2) was caught and fixed with a regression test; the two untested files are exactly where the race condition (#3) and the pointer-capture bug (#2 file location: actually `presenter-app.tsx`, see below) live, and both are still current with zero test coverage as of this writing (`presenter-app.tsx`: 4,478 lines; `use-presenter-session.ts`: 612 lines).

## Verdict

**The working hypothesis holds up, with one important qualification.**

The git archaeology found at least two bug patterns — the pointer-capture-before-drag bug (#1) and the toggle-guard-missing bug (#2) — that are textbook examples of exactly the symptom class reported ("bugs with buttons and keystrokes"): a click that silently does nothing, and a keystroke (Shift+Q/E) that could blank the entire live output. It also found a self-inflicted async race in Next/Previous (#3) that shows this specific file pairing has, historically, fixed a bug in a hotkey/button-driven action by introducing a new bug in the same action one day later — meaning "the file produces this class of bug" is not hypothetical, it is the documented, recent history of these exact files (all within a 4-day window about 12 weeks ago). Both files remain the two largest, highest-churn, zero-test files in the presenter area today, and the team's own fix pattern (extracting pieces into small tested modules) has repeatedly worked around the edges of `presenter-app.tsx` without yet covering its core — so the structural condition that produced these bugs (large, untested, frequently-touched files coordinating async state, pointer events, and keyboard input together) has not been remediated, only partially chipped away at. This is a live, ongoing risk, not a closed chapter.

The qualification: **the one clear, currently-live *parity* gap found (Alt+Q/W/E/R meaning something different in v2 vs v3, finding #2 in section A) is a design/semantics difference, not a bug** — it was not introduced by any of the cataloged "fix" commits and would not show up in a bug-pattern search; it's a legitimate UX parity issue on its own, independent of the untested-file hypothesis. So the full picture is two separate but compounding causes: (a) a genuine historical pattern of pointer/keyboard-handling defects rooted in the untested `presenter-app.tsx`/`use-presenter-session.ts` pair (confirmed), and (b) a same-key-different-meaning trap between v2 and v3 for the Alt-modified shortcuts (confirmed, but not a "bug" — a parity gap). Both plausibly contribute to an operator's experience of "buttons and keystrokes feel confusing/broken compared to v2."

## Sources

- v2 live site: `https://wilayahpresenter.com` (fetched 2026-09-19)
- v2 client bundles: `https://wilayahpresenter.com/_next/static/chunks/pages/index-702d58f060f9cfb4.js`, `.../662-11e84619dbe0c859.js` (module `4739`, hotkey registration; module for "Select Verse" combobox focus-on-keypress), `.../388-4b0b5d530ac30280.js`, `.../pages/_app-26c5f0de88db83b3.js` (hotkey library `useHotkeys`/registration, module `6977`), `.../pages/presenter-eec376d69690bd74.js`, build id `MYMI7XKL_gVsqdRzAvNug`
- `apps/web/src/areas/presenter/services/presenter-hotkeys.ts`
- `apps/web/src/areas/presenter/hooks/use-presenter-hotkeys.ts`
- `apps/web/src/areas/presenter/services/presenter-state.ts`
- `apps/web/src/areas/presenter/hooks/use-presenter-session.ts`
- `apps/web/src/areas/presenter/presenter-app.tsx`
- `docs/testing-guide.md` (lines 37, 66)
- Commits: `f65d35f`, `58e9afb`, `72e3c9b`, `641b518`, `1d1e0df`, `3df6653`, `3d90378`, `24c5a78`, `e49d7c8`, `ca38750`, `0467ab3` (all in this repo, `apps/web/src/areas/presenter/`)

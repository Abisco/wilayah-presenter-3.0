# Decompose presenter-app.tsx

Status: planned, no code moved by this plan. Date: 2026-12-21.

Implements #203, part of #172. The order follows the decision in #174. The cap
and boundary rules come from `file-length-cap.md` (#194) and
`import-boundaries-lint.md` (#195).

## Goal

`apps/web/src/areas/presenter/presenter-app.tsx` (4,473 lines, 4,188 counted
lines) becomes a composition shell of about 300 counted lines. Each area moves
into its own module in a small PR that leaves the app behaving identically. The
file then falls under the 500-line cap and its entry in
`eslint-file-length.config.js` is deleted.

## Non-goals

- No behaviour change in any slice. Bug fixes ride separate PRs (see "No
  behaviour change" below).
- No split of `use-presenter-session.ts` (540 counted lines, its own ratchet
  entry). #174 step 3 covers it as its own work. It can interleave between
  slices but never shares a PR with one. Slices use the hook's current public
  surface.
- No narrowing of the `presenter` prop that panels take today. #174 defers that
  until the panels exist as modules and their real dependencies show.
- No Radix migration of `OperatorHelpPopover`. #174 and #175 attach it to the
  first wave, but it adds Escape and a focus trap, which is a behaviour change.
  It is a separate PR after slice 13 moves the popover.
- No restyle, no copy change, no new feature. The operator help menu needs no
  change in any slice. Each slice PR says so.
- No lazy loading or `Suspense` around extracted components. A split chunk can
  show a loading state, and the console and live output show none.

## Inputs needed from user

None. No provider setup.

## Start conditions

1. This plan is merged. Issue #203 requires it first.
2. #222 (issue #183) is merged (`673b62d`) and the PR for issue #182 is merged.
   Both edit `presenter-app.tsx`. Slice 1 starts only after the #182 PR lands,
   so the first extraction does not move code under an open fix.
3. Every slice branches from the current `main`, not from the previous slice
   (see "Stack plan"). It re-counts the file before it sets its cap.
4. The line ranges below were measured on `origin/main` at `e92ea55`, before
   #222 landed (that PR took the file from 4,193 to 4,188 counted lines). They
   will drift further after the #182 fix. The "Cap after" values are estimates
   computed from the 4,193 start, so subtract about 5 from each. Function and component names are the stable
   handle; find each by name.

## What is in the file

Counted with the same rules as the cap (no blank lines, no comments). The total
at `e92ea55` is 4,193. After #222 the file is 4,473 lines and 4,188 counted
lines, which equals the current ratchet entry.

| Lines (as of `e92ea55`) | Counted | What                                                                                                          |
| ----------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| 1-466                   | 450     | Imports (133), types, constants, help copy (`operatorHelpQuickStartSteps`, `…DetailSections`)                 |
| 467-1778                | 1,215   | `PresenterApp`: wiring, search state, follow room orchestration, handlers, header, search, tools, preview JSX |
| 1779-2075               | 281     | `FollowRoomPanel` and follow room formatters                                                                  |
| 2076-2429               | 335     | `ModeToggle`, `SlideTextSummary`, `OperatorHelpPopover`, `Kbd`, `CollapsibleOperatorSection`                  |
| 2430-2591               | 156     | `PreviewNavigationControls`, `PreviewStepButton`, `PreviewRailActions`, `toolSectionOptions`                  |
| 2592-2883               | 278     | `OperatorToolsPanel`, `ToolSection`                                                                           |
| 2884-3207               | 296     | `PresenterPreviewStrip` and its drag state, `PlaylistPanel`                                                   |
| 3208-4235               | 970     | `DisplaySettingsPanel`, `ColorControl`, background pickers, template pickers                                  |
| 4236-4478               | 212     | `SearchFilterMenu`, search result rendering and labels, `clamp`, `readPersistedOperatorTheme`                 |

`PresenterApp` is the hard part. Moving every named component out of the file
leaves it at about 1,215 + 450 counted lines, still over the cap. The follow room
orchestration (`startFollowRoom`, `publishCurrentFollowRoom`, `endFollowRoom`
and their effects, about 380 lines), the search state and effects, and the
header JSX must leave as well. Slices 15 to 20 cover them.

## Module pattern

Each extraction follows the pattern #174 names, already used by
`text-fit-controls.tsx`, `display-language-controls.tsx` and
`presentation-text-controls.tsx`:

- `components/<name>.tsx`: the component.
- `components/<name>-state.ts`: pure state-transition logic, when the component
  has any.
- `components/<name>.test.tsx`: a `renderToStaticMarkup` smoke test of the moved
  component with representative props. `-state.ts` logic gets unit tests.
- Pure helpers with no React go in `services/` (for example the follow room
  formatters and search labels). That keeps them importable by hooks.
- Hooks go in `hooks/use-<name>.ts`.

Boundary rules that shape the placement (`eslint-import-boundaries.config.js`):

- Hooks may not import `../components`, `..` or area barrels such as
  `../../auth`. A hook takes what it needs as arguments, or imports
  `../../auth/hooks` and `../../<area>/services`.
- Services may not import React, even types. A helper that returns
  `CSSProperties` (`createTemplateThumbnailStyle`) stays beside its component.
- Components reach adapters through hooks and services. Moved code already does.
- New modules are added to `components/index.ts` or `hooks/index.ts` as
  existing ones are. No new barrel layers.

## Slices

One PR per row, merged in order. "Moved" counts are estimates from the table
above. The cap after each slice is the measured count, set in the same PR, and
the cap test fails if it is stale. Expected values are what a clean move
should give, and they ignore the import lines each slice also deletes, so the
real cap usually lands a little lower.

Every slice also runs `pnpm verify`, and `pnpm mock-run:display-stability` when
it touches the preview, display or background code. #173 makes that check
required.

| #   | Slice                                                                                                                                                                                                                                                                                                                                | Moved | Cap after           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------------------- |
| 1   | Follow room panel: `FollowRoomPanel`, `isFollowRoomActiveState`, `getFollowRoomJoinUrl`, `getFollowRoomExpiresAt`, `formatFollowRoomJoinUrl`, `formatFollowRoomTime`, `getFollowRoomErrorMessage`, type `FollowRoomOperatorState`, `followRoomExpiryHours`                                                                           | ~300  | ~3,890              |
| 2   | Preview navigation: `PreviewNavigationControls`, `PreviewStepButton`, `PreviewRailActions`, and `getShortContentTitle`, `hasDistinctTranslation`, `isRtlPreviewText` into one shared services module                                                                                                                                 | ~140  | ~3,750              |
| 3   | Preview strip: `PresenterPreviewStrip`, `PresenterPreviewStripDragState`, `previewStripPageSize`, `initialPreviewStripWindow`. The three strip handlers (`selectPreviewStripItem`, `loadEarlierPreviewStripPage`, `loadLaterPreviewStripPage`) stay in `PresenterApp` with the `previewStripWindow` state and are passed in as props | ~235  | ~3,520              |
| 4   | Preview panel: the `live output preview` `Panel` JSX, with the follow room invite overlay wiring, becomes `PresenterPreviewPanel`                                                                                                                                                                                                    | ~65   | ~3,435              |
| 5   | Template picker leaves: `TemplateChoice`, `TemplateThumbnail`, `createTemplateThumbnailStyle`, `getDisplayTemplateFamilyTheme`, `getRecommendedTemplateFamilies`, `filterTemplateFamilies`, `formatTemplateTags`, `builtInThemeById`                                                                                                 | ~185  | ~3,250              |
| 6   | Template picker section: the style picker state, pointer-down effect and JSX inside `DisplaySettingsPanel` become `TemplatePicker`                                                                                                                                                                                                   | ~140  | ~3,115              |
| 7   | Background picker leaves: `BackgroundColorChoice`, `BackgroundAssetChoice`, `BackgroundAssetThumbnail`, `BackgroundAssetCatalogMessage`, `formatBackgroundAssetOptionMeta`, `formatBackgroundRecommendationSource`, `builtInBackgroundAssetById`, `emptyBackgroundAssetCatalog`                                                      | ~175  | ~2,940              |
| 8   | Background picker section: the background JSX inside `DisplaySettingsPanel` becomes `BackgroundPicker`                                                                                                                                                                                                                               | ~75   | ~2,865              |
| 9   | Display option data: `colorSwatches`, `layoutCopy`, `displayLayoutKinds`, `textPlacementScopeOptions`, `textPlacementZoneOptions`, `languageLayerGapOptions`, `DisplayOptionButton`, `getTextFitGroupVisibility`                                                                                                                     | ~190  | ~2,675              |
| 10  | Display settings panel: `DisplaySettingsPanel` (what is left of it), `ColorControl`, `normalizeHexColor`, `clamp`                                                                                                                                                                                                                    | ~350  | ~2,325              |
| 11  | Playlist and section chrome: `PlaylistPanel`, `ToolSection`, `toolSectionOptions`                                                                                                                                                                                                                                                    | ~120  | ~2,205              |
| 12  | Operator tools shell: `OperatorToolsPanel` (it hosts `CustomContentPanel` and `DeckBuilderPanel`)                                                                                                                                                                                                                                    | ~280  | ~1,925              |
| 13  | Help: `OperatorHelpPopover`, `Kbd`, `operatorHelpQuickStartSteps`, `operatorHelpDetailSections`                                                                                                                                                                                                                                      | ~265  | ~1,660              |
| 14  | Section chrome: `ModeToggle`, `SlideTextSummary`, `CollapsibleOperatorSection`                                                                                                                                                                                                                                                       | ~200  | ~1,460              |
| 15  | Header: the `<header>` JSX (account, feedback, theme, help, Present, follow room button and popover, mode toggle), `readPersistedOperatorTheme`, `operatorThemeStorageKey`                                                                                                                                                           | ~200  | ~1,260              |
| 16  | Search leaves: `SearchFilterMenu`, `SearchResultMeta`, `SearchResultPreviewText`, `HighlightedText`, and the pure helpers (`haveSameSearchResults`, `splitTextByQuery`, `getSearchKindLabel`, `getSearchSourceLabel`, `getSearchFilterOption`, `shouldSearchLocalContent`, `searchFilterOptions`) into services                      | ~210  | ~1,050              |
| 17  | Search state and section: `use-presenter-search` (term, results, filter, open and focus state, debounce effect, outside-click effects, `handleSearchKeyDown`, `presentSearchResult`, `addSearchResult`) and the `Quran search` section JSX                                                                                           | ~270  | ~780                |
| 18  | Search hover fix for #185. A behaviour change, on purpose, and the only one in this plan. See "Where #185 lands"                                                                                                                                                                                                                     | ~0    | ~780                |
| 19  | Follow room hook, part one: `use-follow-room-publish`: `followRoomPublishKey`, `publishCurrentFollowRoom`, the auto-publish effect, the invite reset and expiry effects                                                                                                                                                              | ~230  | ~550                |
| 20  | Follow room hook, part two: `startFollowRoom`, `endFollowRoom`, `copyFollowRoomLink`, `setFollowRoomInviteDisplayMode`, `setFollowRoomAudienceNavigationMode`, `requestFollowRoomSignIn` and the `followRoomState` state                                                                                                             | ~150  | ~400, entry deleted |
| 21  | Shell: `feedbackService` factory, `contentLibrary` composition (`localContentItems`, `searchContent`, `getContentItem`) and the custom content and deck handlers move out. Tidy only: the file is already under 500 counted lines and its `grandfatheredMaxLines` entry went in slice 20                                             | ~100  | none                |

The entry is deleted in slice 20, which first measures under 500 (about 400).
Slice 21 is a tidy. Whichever PR first measures 500 or fewer deletes the entry
in the same PR, because the cap test fails when a listed file stops matching
its entry. Projected size of the finished shell is
300 to 350 counted lines, so there is room to spare.

Dependencies inside the table: 6 needs 5, 8 needs 7, 10 needs 6, 8 and 9, 12
needs 11, 16 needs 2 (it uses `hasDistinctTranslation` and `isRtlPreviewText`),
17 needs 16 and takes `searchContent` as an argument (the `contentLibrary`
composition that owns it moves in slice 21), 19 and 20 need the services from
slice 1. Slice 19's hook takes `followRoomState` and its setter as arguments, and
slice 20 then moves that state into the hook and changes only the call site.
Slice 15 (header) keeps taking the follow room handlers as props until slice 20.
If that churn proves noisy in review, merge 19 and 20. Everything
else can swap order if a slice proves awkward. Pairs that share a component
(5 and 6, 7 and 8) can be reordered with their pair but not split apart by
unrelated slices.

Symbols that would otherwise have no home: the types `OperatorTheme` and
`AccountPrompt` go with slice 15 (header), `ToolSectionId` with slice 11, the
constants `searchResultInteraction` and `searchInputDebounceMs` with slice 17, and
`followRoomAutoPublishDebounceMs` with slice 19.

### What each slice leaves behind in `PresenterApp`

Each slice replaces the moved code with an import and a call site. It keeps
the props and the `presenter` prop shape as they are. State stays where its
lifetime lives: a `useState` that sits in `PresenterApp` today stays in
`PresenterApp` or its hook, because a child that mounts conditionally (the
follow room popover, the help popover, the style picker) resets state on
unmount and a moved `useState` would change that.

## Flows per slice

`docs/qa/README.md` maps `presenter-app.tsx` and `components/` to
`dual-monitor` and `quick-present`. Both `dual-monitor` and `long-text-fit` are
scripted, so they give repeatable evidence. The others are stubs a human or the
`flow-tester` drives by hand, which is weaker evidence, so the smoke tests and
`pnpm mock-run:display-stability` carry more weight on those slices. The
`flow-tester` takes at most two flows per run, so a slice that names three runs
it twice.

| Slice  | Flows that must stay green                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| 1      | `dual-monitor`. No flow covers follow rooms; also run `pnpm mock-run:phase7.5` if it runs locally and say so |
| 2, 3   | `quick-present` (step 4, Previous and Next cards), `dual-monitor`                                            |
| 4      | `dual-monitor`, `long-text-fit` (the preview shows the fit warning)                                          |
| 5, 6   | `dual-monitor`, `long-text-fit`                                                                              |
| 7, 8   | `dual-monitor`, `obs-crop`                                                                                   |
| 9, 10  | `long-text-fit`, `dual-monitor`, `lower-third-asl`                                                           |
| 11     | `quick-present`, `dual-monitor`                                                                              |
| 12     | `announcements`, `quick-present`                                                                             |
| 13     | `quick-present`, `dual-monitor`                                                                              |
| 14     | `dual-monitor`, `quick-present`                                                                              |
| 15     | `dual-monitor`, `quick-present`. Run Present and the output window open                                      |
| 16, 17 | `quick-present`, `hadith-dua`                                                                                |
| 18     | `quick-present` with the hover repro from #185 added as a step                                               |
| 19, 20 | `dual-monitor`, plus the follow room mock run as in slice 1                                                  |
| 21     | `dual-monitor`, `quick-present`, `refresh-recovery` (the shell owns the session wiring)                      |

A slice that changes the paths in the `docs/qa/README.md` table, for example by
moving `presenter-app.tsx` content into a new directory the table does not
list, updates the table in the same PR. `pnpm test` fails until it does. New
files under `components/` already match the `areas/presenter/components/` rows.
New files under `hooks/` and `services/` match no row unless they use the listed
names. A slice that adds a hook or service the table misses says so in its PR
body and adds the row.

The `flow-tester` report goes into each slice PR under `## Validation`, as
`docs/agent-coding-practices.md` describes. Screenshots of failed steps, and
the evidence the flow docs list, go under `## Screenshots`. Every slice
that renders the console includes before and after desktop and narrow
screenshots, and they must match.

## Risk to live output per slice

The live output reads session state through `usePresenterSession`. The console
touches it only through `presenter.*` calls (`next`, `previous`,
`presentContentNow`, `selectEntry`, `setDisplay`, `setMode`, `openOutputWindow`,
`setFollowRoomInvite`). A slice endangers live output by rewiring one of those
calls to the wrong handler, by dropping a prop, or by changing a component's
mount lifetime. No slice touches `presenter-output.tsx`, `output-frame.tsx` or
`packages/presenter`.

| Slice   | Risk                                                                                                                                                                                                                                          | Level  |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1       | Panel is operator only. It calls `setFollowRoomInviteDisplayMode`, which changes the invite overlay shown on the live output. A swapped handler shows the wrong invite                                                                        | Low    |
| 2, 3    | Previous, Next and the strip are the main live navigation. A wrong handler puts the wrong slide live. The strip's pointer drag state (`dragStateRef`, the click suppression) must move whole, and the strip must not remount on parent render | High   |
| 4       | Hosts the preview stage and the fit warning. A changed `key` or an extra wrapper can remount the preview, which `mock-run:display-stability` checks for                                                                                       | Medium |
| 5 to 10 | Display, template and background changes show on the live output at once. A lost prop leaves a control that does nothing, so the smoke test must click each control and assert the `onDisplayChange` call                                     | High   |
| 11, 12  | Playlist Remove and Select call `removeEntry` and `selectEntry`. `OperatorToolsPanel` carries about 40 props. A dropped one fails silently in the stub flows                                                                                  | Medium |
| 13, 14  | No session calls. Help popover has no effect on output                                                                                                                                                                                        | Low    |
| 15      | Holds Present (`openOutputWindow`) and the mode toggle (`setPresentationMode`, which calls analytics). Both must keep their order and arguments                                                                                               | Medium |
| 16, 17  | Search Enter calls `presentContentNow`. `use-presenter-search` owns debounce and focus state. A changed effect dependency changes when results appear                                                                                         | High   |
| 18      | Changes which row Enter presents. See below                                                                                                                                                                                                   | Medium |
| 19, 20  | Auto-publish timers and the expiry effect move. Wrong effect order or dependencies can publish too often, never publish, or drop the invite overlay                                                                                           | Medium |
| 21      | `contentLibrary` is what `usePresenterSession` receives. A new object identity each render restarts the session's effects                                                                                                                     | High   |

A High slice does not wait for a reviewer to find the problem. Its smoke test
asserts the call arguments for every moved control, and its PR body lists each
`presenter.*` call site before and after.

## No behaviour change

This is a rule for every slice except 18, which is the separate bug-fix PR that
#203's criterion ("bug fixes ride separate PRs") permits.

- A slice moves code. It does not fix, rename for taste, reorder, simplify or
  restyle it. JSX and Tailwind classes stay byte-identical. Effects keep their
  order and dependency arrays. Hooks inside `PresenterApp` keep their call order.
- If a slice finds a bug, it files an issue and leaves the bug in place. The fix
  is its own PR, rebased on main, and it adds the regression test for it.
- The reliability tests #174 pairs with the preview strip, navigation and session
  split (pointer capture before drag, the Next and Previous stale closure race,
  the `Shift+Q` and `Shift+E` toggle guard) reproduce known bugs, so each fails
  today. A slice cannot carry a failing test. Slices 2 and 3 add scenarios that
  pass on current behaviour: click a strip item, step with Next and Previous. The
  bug-reproducing scenario lands with its fix PR, after the extraction, where it
  is easier to write against a small module.
- The PR body lists every changed line that is not a pure move. Review with
  `git diff --color-moved`. A reviewer who cannot account for a non-moved line
  asks for it to be removed.
- Prop shapes, exported names and the `PresenterApp` public props
  (`backgroundAssetCatalogOverride`) do not change.

## Where #185 lands

Issue #185: Enter presents the mouse-hovered search result, not the highlighted
one. The cause is in the result row: `onMouseEnter={() => setFocusedSearchIndex(index)}`
moves keyboard focus when a resting pointer happens to sit over the dropdown, and
`handleSearchKeyDown` then presents `focusedSearchResult`.

#203 says to fold it into the search slice and also says no slice changes
behaviour. This plan does both: it lands in the search slice, as its own final
PR (18), after slices 16 and 17 have moved the code into `use-presenter-search`
and the result list component. That keeps the extraction a pure move and the
fix a small diff against a small module.

The fix decision is for slice 18, not this plan, but its constraint is #185's
expected behaviour: hover must not change the keyboard-active row until the
pointer actually moves, and Enter always presents the highlighted row. Slice 18
adds a state test for that rule, the hover repro as a `quick-present` step, and
a before and after screenshot. It states in its PR body that it changes
behaviour and that the operator help menu needs no change unless it describes
hover.

If #185 is fixed earlier, as the issue allows when the fix is trivial, slices 16
and 17 rebase onto it like any other fix. Slice 18 then closes by confirming
the test exists.

## Architecture decisions

### Many small slices, one at a time

- Decision: 21 PRs, each moving about 300 counted lines or fewer, merged one at
  a time from a fresh `main`.
- Why: the file is edited by every operator-console bug fix and also sets the
  ratchet. A PR that moves a few hundred lines is reviewable with
  `--color-moved`, and a failed slice reverts alone. The cap test forces the cap
  to move in each PR, so two open slices conflict on the same line of
  `eslint-file-length.config.js` whatever they touch.
- Tradeoff: more PRs and more rebasing than five big extractions. A single move
  that is 300 counted lines is about 330 raw lines, so its diff is near 700
  changed lines, over the 500 target in `docs/agent-coding-practices.md`. A pure
  move of one component, reviewed with `--color-moved`, is the accepted
  exception. Its PR body says so. A component bigger than that
  (`DisplaySettingsPanel`, `PresenterApp`) is split by section first.
- Consequence: no parallel slices. A bug fix for the same area waits for, or
  rebases onto, the open slice.
- Revisit trigger: slices keep needing more than one review round, or a fix
  PR is blocked behind the decomposition for more than a week.

### Order: reliability first, shell last

- Decision: follow room panel first, then preview navigation and strip, then
  display, tools and chrome, then search, then the orchestration left in
  `PresenterApp`.
- Why: #174 orders by where the reported bugs live. The panel is a self-contained
  proof of the pattern. Navigation and strip carry the swallowed-click bug and
  sit nearest the live output. Display, background and template unblock #178.
  Search goes late because its state is tangled with `PresenterApp`, and #185 is
  best fixed in a small module.
- Tradeoff: the highest-risk slices (2 and 3) come before the pattern has
  more than one example. Slice 1 exists to reduce that.
- Consequence: the hardest part, the 1,215-line `PresenterApp` body, is last, so
  the file only crosses the cap in slice 20 or 21. The ratchet still steps down
  every PR.
- Revisit trigger: slice 3 shows a prop-wiring bug the smoke tests missed. Add a
  mounted-DOM interaction test to the pattern before slice 5.

### Hooks take their inputs; services hold the pure parts

- Decision: follow room and search orchestration become hooks that receive auth
  state, services and the session as arguments. Pure formatters and labels go
  to `services/`.
- Why: the boundary lint forbids hooks from importing components and area
  barrels, and services from importing React.
- Tradeoff: hook signatures are long at first, such as `cloudAuth.state`,
  `followRoomServices` and `presenter`.
- Consequence: the long signatures are the real dependency list. They give #174's
  deferred decision on narrower hooks something concrete to read.

## Stack plan

Independent PRs, not a Graphite stack. Each slice branches from the current
`main` after the previous slice merged. A stack of slices would restack every
branch on each fix that touches `presenter-app.tsx`, which is what this plan
tries to avoid.

The one allowed exception is a leaf and its section (5 and 6, 7 and 8): both
may be open together, stacked per `docs/stacked-pr-workflow.md`, with the second
based on the first. Both modify the cap line, so the second re-measures after
the first merges.

## Test plan

Unit: `-state.ts` logic and the pure services (follow room formatters, search
labels, template filters).

Component: a `renderToStaticMarkup` smoke test per moved component. Slices
marked High in the risk table also click each moved control and assert the
callback arguments, which static markup cannot do. #175 decided on
`@testing-library/react` and `jsdom` for that, but neither is in
`package.json` at `e92ea55`. If #175's implementation has not landed when slice 1
merges, it lands as its own tooling PR before slice 2. A High slice does not
start without it.

Browser: `pnpm mock-run:display-stability` on slices 2 to 10 and 21, run
locally because `.github/workflows/verify.yml` runs only `pnpm verify`. The
`flow-tester` per the flow table.

Visual: before and after desktop and narrow console screenshots in each slice
PR that renders the console. The images must match. Any difference is a
behaviour change and needs an explanation or a fix.

## Success criteria

- Every slice merged with `pnpm verify` green and a `flow-tester` report in its PR.
- Slice 18 is the only slice whose PR says it changes behaviour.
- `presenter-app.tsx` is at or under 500 counted lines, and its entry is gone
  from `grandfatheredMaxLines`.
- The cap in `eslint-file-length.config.js` was lower after every slice than
  before it, except slice 18 (a fix, not a move), which leaves it unchanged.
- #185 is closed by slice 18.

## Rollback plan

Revert the slice PR. A slice is a move with call sites, so a revert restores the
old code. A later slice that edited the same lines reverts first. The cap test
fails with the old code and the new cap, so the revert also restores the old
cap.

## Open questions

- Who adds `@testing-library/react` and `jsdom`? #175 decided it, and it is the
  one prerequisite the High slices have beyond this plan.
- Is `feedbackService` (slice 21) importable from a hook? It imports from
  `../feedback`, which a hook may not reach through the barrel. If
  `../../feedback/services` does not export it, it stays in the shell and the
  shell ends about 20 lines larger. Slice 21 checks.
- Should the missing follow room flow be written before slice 1? Not required
  here. Add one only if slices 19 and 20 show the mock run is not enough.

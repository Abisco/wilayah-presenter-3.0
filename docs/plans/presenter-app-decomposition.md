# Decompose presenter-app.tsx

Status: re-planned after the console redesign (#226, finished in #237). No
slice has landed yet. Date: 2026-12-21, amended 2026-12-23.

Implements #203, part of #172. The order follows the decision in #174. The cap
and boundary rules come from `file-length-cap.md` (#194) and
`import-boundaries-lint.md` (#195).

## What the redesign changed

`console-redesign.md` decided that the redesign goes first and this plan is
re-planned after it. That is done. The redesign deleted or replaced the code that
slices 2, 3, 4, 11, 12, 14, 16, 17 and 18 would have moved, and it moved the
Library, the stage, the Queue and the Display column into their own
components and hooks under `components/` and `hooks/`. `presenter-app.tsx` went
from 4,188 to 2,634 counted lines (its cap came down with the slice PRs of the
redesign). What is left to split is below. The old slice numbers are kept so
earlier references still resolve.

| Old slice                      | Fate                                                                                                                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2, 3, 4                        | Dropped. `PreviewNavigationControls`, the strip and the preview panel are gone. The stage is `console-stage.tsx` and `console-action-row.tsx`, the list is the Library                              |
| 11, 12                         | Dropped. The Playlist became the Queue (`queue-panel.tsx`, `queue-section.tsx`), and the Tools panel was deleted: Recitations and Notices are Library tabs, their editors are `library-editors.tsx` |
| 16, 17                         | Dropped. Search is `use-library-search.ts`, `library-search-state.ts` and `library-search-runner.ts`, with its result list in `library-search-results.tsx`                                          |
| 1, 5 to 10, 13, 15, 19, 20, 21 | Still to do, re-measured below. Slice 15 no longer carries a mode toggle, and the header Present button is now Output                                                                               |

## Goal

`apps/web/src/areas/presenter/presenter-app.tsx` (now 2,801 lines, 2,634 counted
lines; it was 4,473 and 4,188 when this plan was written) becomes a composition
shell of about 300 to 500 counted lines. Each area moves
into its own module in a small PR that leaves the app behaving identically. The
file then falls under the 500-line cap and its entry in
`eslint-file-length.config.js` is deleted.

## Non-goals

- No behaviour change in any slice. Bug fixes ride separate PRs (see "No
  behaviour change" below).
- No split of `use-presenter-session.ts` (482 counted lines, under the 500 cap, so
  it has no ratchet entry now). #174 step 3 covers it as its own work. It can interleave between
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

1. The console redesign is merged (#227 to #235, with the cleanup in #237). It is,
   and nothing else gates this plan. #206 and #236 (the single-monitor stage) edit
   the stage in `presenter-app.tsx`, so a slice that touches the same JSX waits
   for that PR or rebases onto it.
2. Every slice branches from the current `main`, not from the previous slice
   (see "Stack plan"). It re-counts the file before it sets its cap.
3. The line ranges below were measured on `origin/main` after #249 (the last
   redesign slice) with the file at 2,801 lines, 2,634 counted. They drift with
   every fix. Function and component names are the stable handle; find each by
   name.

## What is in the file

Counted with the same rules as the cap (no blank lines, no comments). The total
is 2,634, which equals the ratchet entry.

| Lines (after #249) | Counted | What                                                                                                                               |
| ------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1-293              | 281     | Imports, types, constants (colour swatches, layout copy, text placement options), follow room constants                            |
| 294-1265           | 905     | `PresenterApp`: session wiring, Library and Queue handlers, follow room orchestration, hotkeys, header, three-column console JSX   |
| 1266-1562          | 281     | `FollowRoomPanel` and follow room formatters                                                                                       |
| 1563-1691          | 123     | `OperatorHelpPopover`, `Kbd` (the help copy itself is `services/operator-help-content.ts`)                                         |
| 1692-1751          | 55      | `PreviewRailActions` (the chorus row under the stage), `SideSection`                                                               |
| 1752-2210          | 442     | `DisplaySettingsPanel`                                                                                                             |
| 2211-2402          | 177     | `getTextFitGroupVisibility`, `DisplayOptionButton`, `ColorControl`, `normalizeHexColor`                                            |
| 2403-2585          | 172     | Background pickers: `BackgroundColorChoice`, `BackgroundAssetChoice`, `BackgroundAssetThumbnail`, catalogue message and formatters |
| 2586-2782          | 182     | Template pickers: `TemplateChoice`, `TemplateThumbnail`, thumbnail style, family filters                                           |
| 2783-2802          | 16      | `clamp`, `readPersistedOperatorTheme`                                                                                              |

`PresenterApp` is still the hard part. Moving every named component out of the file
leaves it at about 905 + 281 counted lines, over the cap. The follow room
orchestration (`startFollowRoom`, `publishCurrentFollowRoom`, `endFollowRoom`
and their effects, about 380 lines) and the header JSX must leave as well, and
the imports shrink as code moves. Slices 15, 19 and 20 cover them. Measure after slice 20: if the
shell is still over 500, slice 21 moves the Library and Queue handler wiring into hooks
until it is not.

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

| #   | Slice                                                                                                                                                                                                                                                                                                                                                                           | Moved | Cap after |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------- |
| 1   | Follow room panel: `FollowRoomPanel`, `isFollowRoomActiveState`, `getFollowRoomJoinUrl`, `getFollowRoomExpiresAt`, `formatFollowRoomJoinUrl`, `formatFollowRoomTime`, `getFollowRoomErrorMessage`, type `FollowRoomOperatorState`, `followRoomExpiryHours`                                                                                                                      | ~280  | ~2,350    |
| 5   | Template picker leaves: `TemplateChoice`, `TemplateThumbnail`, `createTemplateThumbnailStyle`, `getDisplayTemplateFamilyTheme`, `getRecommendedTemplateFamilies`, `filterTemplateFamilies`, `formatTemplateTags`, `builtInThemeById`                                                                                                                                            | ~180  | ~2,170    |
| 6   | Template picker section: the style picker state, pointer-down effect and JSX inside `DisplaySettingsPanel` become `TemplatePicker`                                                                                                                                                                                                                                              | ~100  | ~2,070    |
| 7   | Background picker leaves: `BackgroundColorChoice`, `BackgroundAssetChoice`, `BackgroundAssetThumbnail`, `BackgroundAssetCatalogMessage`, `formatBackgroundAssetOptionMeta`, `formatBackgroundRecommendationSource`, `builtInBackgroundAssetById`, `emptyBackgroundAssetCatalog`                                                                                                 | ~170  | ~1,900    |
| 8   | Background picker section: the background JSX inside `DisplaySettingsPanel` becomes `BackgroundPicker`                                                                                                                                                                                                                                                                          | ~60   | ~1,840    |
| 9   | Display option data: `colorSwatches`, `layoutCopy`, `displayLayoutKinds`, `textPlacementScopeOptions`, `textPlacementZoneOptions`, `languageLayerGapOptions`, `DisplayOptionButton`, `getTextFitGroupVisibility`                                                                                                                                                                | ~140  | ~1,700    |
| 10  | Display settings panel: `DisplaySettingsPanel` (what is left of it), `ColorControl`, `normalizeHexColor`, `clamp`                                                                                                                                                                                                                                                               | ~300  | ~1,400    |
| 13  | Help: `OperatorHelpPopover`, `Kbd`. The copy already lives in `services/operator-help-content.ts`                                                                                                                                                                                                                                                                               | ~125  | ~1,280    |
| 15  | Header: the `<header>` JSX (account, feedback, theme, help, Output, follow room button and popover), `readPersistedOperatorTheme`, `operatorThemeStorageKey`                                                                                                                                                                                                                    | ~150  | ~1,130    |
| 19  | Follow room hook, part one: `use-follow-room-publish`: `followRoomPublishKey`, `publishCurrentFollowRoom`, the auto-publish effect, the invite reset and expiry effects                                                                                                                                                                                                         | ~230  | ~900      |
| 20  | Follow room hook, part two: `startFollowRoom`, `endFollowRoom`, `copyFollowRoomLink`, `setFollowRoomInviteDisplayMode`, `setFollowRoomAudienceNavigationMode`, `requestFollowRoomSignIn` and the `followRoomState` state                                                                                                                                                        | ~150  | ~750      |
| 21  | Shell: `feedbackService` factory, `contentLibrary` composition (`localContentItems`, `searchContent`, `getContentItem`), `PreviewRailActions` and `SideSection`, and the Library, Queue, custom content and deck handlers move into hooks until the file is 500 counted lines or fewer. Its `grandfatheredMaxLines` entry is deleted in the PR that first measures 500 or fewer | ~250  | none      |

After slice 20 the file is still about 750 counted lines on these estimates, so
slice 21 is not a tidy any more: it moves the Library and Queue handler wiring
into hooks too. Whichever PR first measures 500 or fewer deletes the entry in
the same PR, because the cap test fails when a listed file stops matching its
entry. Projected size of the finished shell is 400 to 500 counted lines. If
slice 21 proves too big for one readable PR, split it by handler group and keep
the cap falling in each part.

Dependencies inside the table: 6 needs 5, 8 needs 7, 10 needs 6, 8 and 9, 19 and
20 need the services from slice 1. Slice 19's hook takes `followRoomState` and its setter as arguments, and
slice 20 then moves that state into the hook and changes only the call site.
Slice 15 (header) keeps taking the follow room handlers as props until slice 20.
If that churn proves noisy in review, merge 19 and 20. Everything
else can swap order if a slice proves awkward. Pairs that share a component
(5 and 6, 7 and 8) can be reordered with their pair but not split apart by
unrelated slices.

Symbols that would otherwise have no home: the types `OperatorTheme` and
`AccountPrompt` go with slice 15 (header), and `followRoomAutoPublishDebounceMs`
with slice 19.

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
| 5, 6   | `dual-monitor`, `long-text-fit`                                                                              |
| 7, 8   | `dual-monitor`, `obs-crop`                                                                                   |
| 9, 10  | `long-text-fit`, `dual-monitor`, `lower-third-asl`                                                           |
| 13     | `quick-present`, `dual-monitor`                                                                              |
| 15     | `dual-monitor`, `quick-present`. Open the output window with the header Output button                        |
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
`presentContentNow`, `selectEntry`, `setDisplay`, `openOutputWindow`,
`setFollowRoomInvite`). A slice endangers live output by rewiring one of those
calls to the wrong handler, by dropping a prop, or by changing a component's
mount lifetime. No slice touches `presenter-output.tsx`, `output-frame.tsx` or
`packages/presenter`.

| Slice   | Risk                                                                                                                                                                                                      | Level  |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1       | Panel is operator only. It calls `setFollowRoomInviteDisplayMode`, which changes the invite overlay shown on the live output. A swapped handler shows the wrong invite                                    | Low    |
| 5 to 10 | Display, template and background changes show on the live output at once. A lost prop leaves a control that does nothing, so the smoke test must click each control and assert the `onDisplayChange` call | High   |
| 13      | No session calls. Help popover has no effect on output                                                                                                                                                    | Low    |
| 15      | Holds the Output button (`openOutputWindow`) and the follow room button. Both must keep their order and arguments                                                                                         | Medium |
| 19, 20  | Auto-publish timers and the expiry effect move. Wrong effect order or dependencies can publish too often, never publish, or drop the invite overlay                                                       | Medium |
| 21      | `contentLibrary` is what `usePresenterSession` receives. A new object identity each render restarts the session's effects                                                                                 | High   |

A High slice does not wait for a reviewer to find the problem. Its smoke test
asserts the call arguments for every moved control, and its PR body lists each
`presenter.*` call site before and after.

## No behaviour change

This is a rule for every slice. Bug fixes ride separate PRs, as #203's criterion
requires.

- A slice moves code. It does not fix, rename for taste, reorder, simplify or
  restyle it. JSX and Tailwind classes stay byte-identical. Effects keep their
  order and dependency arrays. Hooks inside `PresenterApp` keep their call order.
- If a slice finds a bug, it files an issue and leaves the bug in place. The fix
  is its own PR, rebased on main, and it adds the regression test for it.
- The reliability tests #174 pairs with the preview strip, navigation and session
  split (pointer capture before drag, the Next and Previous stale closure race,
  the `Shift+Q` and `Shift+E` toggle guard) reproduce known bugs, so each fails
  today. A slice cannot carry a failing test. Slices that touch the arrows or
  the Library list add scenarios that pass on current behaviour. The
  bug-reproducing scenario lands with its fix PR, after the extraction, where it
  is easier to write against a small module.
- The PR body lists every changed line that is not a pure move. Review with
  `git diff --color-moved`. A reviewer who cannot account for a non-moved line
  asks for it to be removed.
- Prop shapes, exported names and the `PresenterApp` public props
  (`backgroundAssetCatalogOverride`) do not change.

## #185 is done

Issue #185 (Enter presented the mouse-hovered search result, not the highlighted
one) was fixed by the redesign's Library search (#231, `library-search-state.ts`):
hover is styling only and Enter presents the keyboard highlight. The old plan to
fix it as its own slice 18 after the search slices is therefore gone, and every
remaining slice is a pure move.

## Architecture decisions

### Many small slices, one at a time

- Decision: 12 PRs (slices 1, 5 to 10, 13, 15, 19, 20 and 21), each moving about 300 counted lines or fewer, merged one at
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

- Decision: follow room panel first, then display, template and background,
  then help and header, then the orchestration left in `PresenterApp`.
- Why: #174 orders by where the reported bugs live. The panel is a self-contained
  proof of the pattern. The navigation, strip and search bugs it ranked first are
  gone with the redesign. Display, background and template unblock #178 and are
  the largest pure moves left.
- Tradeoff: the display slices (5 to 10) are the highest-risk ones left, and they
  come with one example of the pattern behind them. Slice 1 exists to reduce that.
- Consequence: the hardest part, the 905-line `PresenterApp` body, is last, so the
  file only crosses the cap in slice 21. The ratchet still steps down every PR.
- Revisit trigger: slice 5 shows a prop-wiring bug the smoke tests missed. Add a
  mounted-DOM interaction test to the pattern before slice 6.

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

Browser: `pnpm mock-run:display-stability` on slices 5 to 10 and 21, run
locally because `.github/workflows/verify.yml` runs only `pnpm verify`. The
`flow-tester` per the flow table.

Visual: before and after desktop and narrow console screenshots in each slice
PR that renders the console. The images must match. Any difference is a
behaviour change and needs an explanation or a fix.

## Success criteria

- Every slice merged with `pnpm verify` green and a `flow-tester` report in its PR.
- No slice's PR says it changes behaviour.
- `presenter-app.tsx` is at or under 500 counted lines, and its entry is gone
  from `grandfatheredMaxLines`.
- The cap in `eslint-file-length.config.js` was lower after every slice than
  before it.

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

# Phase 1: Current Parity

Status: complete and merged in PR 12
Owner scope: personal project
Date: 2026-06-21
Merged commit: `d5f901e feat(presenter): complete phase 1 interaction model`

## Goal

Rebuild the core Wilayah Presenter workflow so a mosque can run a normal Quran
overlay program on v3 without losing the behaviors that made v2 useful.

Phase 1 is about trust and buy-in. It proves the new architecture can do the old
job cleanly before we add accounts, hadith, duas, ziyarat, marshiya/noha/matam
deck building, public publishing, AI, or the Tauri desktop shell.

## Completion Notes

Phase 1 is closed. The corrected interaction model, mock run, output layout
polish, dark mode, mobile collapse behavior, Quran navigation, virtual
Bismillah, local persistence, hotkeys, and Phase 1 docs were merged through PR 12.

Future phases may still improve visual design, add richer content sources, or
replace temporary local implementations, but those are not Phase 1 blockers.

## Product Boundary

Wilayah Presenter is not replacing OBS or PowerPoint. It is a fast contextual
overlay tool for mosque programs: search, queue, present, and keep the audience
able to follow along.

The Phase 1 app should feel modern and guided, not like a dense control booth.
The primary path is Browse Mode, which initially browses Quran content and is
generalized in Phase 2 for other ordered corpus sources:

```text
Open app -> Al-Fatihah 1:1 is live -> search/select a verse or surah -> present now -> next/previous Quran navigation
```

Playlist Mode is a secondary explicit mode for prepared service order:

```text
Open playlist drawer -> select playlist item -> next/previous playlist navigation
```

Power controls still exist, but they should sit behind calm panels, drawers,
menus, or obvious icon controls rather than overwhelming new volunteers.

## Non-Goals

- no Supabase auth or user accounts
- no mosque workspaces
- no public publishing
- no moderation queue
- no AI features
- no Thaqalayn integration
- no dua or ziyarat corpus import
- no marshiya/noha/matam builder
- no Tauri desktop shell
- no PDF import
- no audio follow-along
- no production cutover from the existing website

## V2 Parity Requirements

These are the Phase 1 buy-in requirements from the current Wilayah Presenter
usage:

- fast Quran lookup
- Arabic plus translation display
- Ali Quli Qara'i available as a translation option
- data model supports multiple translations/languages from the beginning
- default Browse Mode separate from playlist/queue mode
- Quran next/previous navigation across surah boundaries
- virtual Bismillah before every new surah except Surah 1 and Surah 9
- explicit Playlist Mode that starts only when the operator selects a playlist
  item
- mixed-content-ready playlist entry model, even if Phase 1 ships Quran first
- hotkey navigation
- lower third
- lower-third-left
- full output
- presenter-left output
- output window plus operator-page preview/control
- local persistence for booth settings and prepared queue
- operator-controlled bounded auto-resize when content is too large
- no loading state on the live output once something is sent live
- fresh local state defaults to `Al-Fatihah 1:1` live in lower-third mode
- output route opened directly also defaults to `Al-Fatihah 1:1`
- operator workspace fits in one viewport; panels may scroll internally, but the
  page itself should not scroll

V3 does not need to migrate old v2 localStorage settings. Fresh v3 storage is
acceptable.

## Old App Findings

The v2 app keeps most behavior in React hooks:

- `useHotkeyHandler.ts` owns font size, toggle, and next/previous hotkeys.
- `hooksProvider.tsx` stores settings, current verse number, playlist, and a
  random broadcaster window id.
- `broadcastHandlerHook.ts` uses a shared broadcast channel to sync verse,
  playlist, and settings changes across windows.
- `Toolbar.tsx` opens `/presenter` in a new window, but this should not be
  blindly preserved if the v3 operator page becomes the simpler control surface.
- `Presentation.tsx` renders the output layouts directly from settings and
  verse state.
- Quran data was seeded from local JSON files, including a special Qarai seed.

Phase 1 should preserve the workflow but move behavior into typed domain,
presenter, data, and app-service boundaries.

## Source Decisions

### Quran Arabic

Use a replaceable Quran repository interface. The first implementation may use a
local static dataset or a small generated fixture while the UI and renderer are
being built. The implementation must not call remote Quran APIs directly from
React components.

Quran.Foundation / Quran.com remains the preferred future external provider for
verified Quran text, verse fields, and word-by-word data. Its documented verse
API supports Arabic fields, translation IDs, and word-level translation data.

### Ali Quli Qara'i Translation

Phase 1 must preserve support for Ali Quli Qara'i. This project is
non-commercial, and the user has approved treating Qarai as acceptable for Phase
1 non-commercial mosque/open-source usage.

Working assumption for the beta stack:

- keep the translation source behind an adapter/import boundary
- use the existing v2 Quran JSON files as an approved Phase 1 import source
- include source and translator metadata in generated Quran content items so the
  operator can tell which translation is being shown
- do not treat the Qarai text as the only possible translation
- do not couple UI labels or models to Qarai as a singleton
- do not make formal attribution UI a blocker for Phase 1

If the project ever changes to commercial usage or broad packaged
redistribution, revisit the source approval before that release.

### Word-By-Word Future Path

Model translations as a collection from day one. Word-by-word data should become
another segment/source layer later, probably through Quran.Foundation words data.
Do not build the renderer in a way that assumes one Arabic string maps to one
English string forever.

### Quran Browse Navigation

Quran Browse Mode needs a Quran navigation layer separate from playlist
navigation. Do not mutate canonical Quran data to add fake verse records.

Canonical Quran data remains source-accurate:

- Surah 1 starts at `1:1`.
- Surah 9 starts at `9:1`.
- Other surahs start at `n:1`.
- No canonical `n:0` verse is stored as source Quran data.

Presentation navigation may create a virtual Bismillah item:

- internal id shape: `quran:bismillah:{surahNumber}`
- appears before every surah except Surah 1 and Surah 9
- renders with the same output style as a normal Quran item
- display title should be the surah name, such as `Surah Yasin`, not
  `Before Surah Yasin` or `36:0`
- internal metadata may mark it as virtual Bismillah for navigation/debugging,
  but visible output source text should use a human label such as
  `Surah Yasin (36)`
- should be generated by the Quran navigation service, not imported as a real
  verse
- may be added to a playlist, but must remain a virtual presentation item rather
  than canonical Quran source data

Navigation examples:

- `17:80` next -> `17:81`
- last verse of Surah 17 next -> `quran:bismillah:18`
- `quran:bismillah:18` next -> `18:1`
- `18:1` previous -> `quran:bismillah:18`
- `quran:bismillah:18` previous -> last verse of Surah 17
- last verse of Surah 8 next -> `9:1`, with no Bismillah before Surah 9
- last verse of Surah 1 next -> `quran:bismillah:2`

Search target behavior:

- verse-specific search, such as `36:1`, presents that exact verse
- surah-only search, such as `Yasin` or `36`, presents virtual Bismillah first
  when applicable
- surah-only search for Surah 1 presents `1:1`
- surah-only search for Surah 9 presents `9:1`
- a pure number, such as `36`, means Surah 36 rather than global verse number 36
- surah-start results should appear above text matches for the same query
- Quran ranges, such as `36:1-5`, are not required in Phase 1. Future AI or
  playlist-building features may turn ranges into prepared playlist entries.

## Architecture Decisions

### App Route Shape

Use client-side routes selected from `window.location.pathname` during Phase 1:

- `/` for the operator workspace
- `/output` for live output

Do not ship a separate `/presenter` route in Phase 1. The default operator page
should become the simple presenter/control surface with search, live preview,
mode, previous/next context, and drawers for advanced controls. A separate
stage/presenter view can be added later if a real workflow demands it.

Why: React Router is not necessary for the first small route set, and keeping
the router local avoids adding dependency weight. Revisit when we add nested
libraries, account pages, or protected routes.

### State Shape

Create an app-level presenter store/service in `apps/web/src/areas/presenter`.

It should own:

- presenter mode: `source-browse` or `playlist`
- selected content id
- active Browse item id
- queue entries
- active queue index
- active/focused search result
- selected output look
- display settings
- search term/result state
- second-window broadcast messages

Why: state is app-specific, but domain and renderer rules must stay package
owned. This keeps React components thin without prematurely adding Redux,
Zustand, or server state libraries.

### Presenter Modes

Phase 1 must not collapse source browsing and playlist navigation into one
queue-first model. V2 operators often search a verse and then move directly to
the next Quran verse without preparing a playlist. Phase 2 generalizes this
same behavior so duas, ziyaraat, hadith chapters, and future corpus sources can
advance through their own natural order without first becoming playlists.

Use two explicit modes:

- `source-browse`: default mode. Next/previous follows the current source
  sequence. Quran keeps special handling for virtual Bismillah and surah
  rollover.
- `playlist`: entered only by explicitly selecting/presenting a playlist item.
  Next/previous follows playlist entries.

Mode transition rules:

- Fresh app state starts in `source-browse` with `Al-Fatihah 1:1` live.
- Opening `/output` directly with no existing state also renders
  `Al-Fatihah 1:1`.
- `Present now` from a search result presents that item and exits Playlist Mode
  into Browse Mode.
- `Add to playlist` only appends the item. It must not change the current live
  mode or current live item.
- Clicking/presenting a playlist row enters Playlist Mode and marks that row as
  the active playlist item.
- In Playlist Mode, next/previous previews and navigates only playlist entries.
  Do not also show the Browse next item as secondary context; that creates
  mode confusion.
- Future decks inside playlists should advance internal deck slides first. After
  the final deck slide, next may move to the next playlist item.

The UI must always make the current mode, live item, previous target, and next
target visible enough that an operator can predict what the next hotkey will do.

### Cross-Window Sync

Treat cross-window sync as a reliability feature, not a small browser API call.
`BroadcastChannel` can create stale-callback, duplicate-listener,
self-echo-loop, tab-close, and hydration-order bugs if it is wired directly in
components.

Phase 1 product decision: the output window should update instantly when the
operator changes the live item or display settings. Later, an explicit preview
mode can allow the operator to inspect content without pushing it live.

If Phase 1 or a later phase uses `BroadcastChannel`, put it behind an app
service/hook boundary with:

- stable channel names
- unique window/session ids
- explicit message schema and version
- reducer-style message handling
- self-sent message suppression
- listener cleanup on unmount
- localStorage or direct-state fallback for test and unsupported-browser paths
- error handling for malformed or unknown messages

Do not call `new BroadcastChannel(...)` directly from page components. Use a
dedicated service and a hook that can be tested without real browser windows.

### Data Layer

Keep source-specific loading in `packages/data`. The app should talk to a
repository/service interface, not to JSON files, remote APIs, or localStorage
directly.

Recommended package shape:

```text
packages/data/src/quran/
  index.ts
  quran-repository.ts
  quran-fixtures.ts
  quran-search.ts
  quran-content-adapter.ts
```

### Presenter Layer

Keep output-ready logic in `packages/presenter`:

- frame building
- output look defaults
- live-output validation
- text fit configuration
- queue navigation primitives if they are renderer-facing

React output components may render frames, but they should not decide what a
source item means.

### UI Layer

Use `@wilayah/ui/components` primitives and Tailwind utility classes. Repeated
patterns become UI components instead of plain reusable CSS.

Suggested app folder shape:

```text
apps/web/src/
  areas/presenter/
    components/
    hooks/
    services/
    presenter-app.tsx
    presenter-output.tsx
    presenter-stage-view.tsx
  lib/
    browser-storage.ts
    route.ts
```

Feature components may import relatively within the area. Cross-package UI
imports should use the public barrel:

```ts
import { Button, Panel } from '@wilayah/ui/components'
```

### Operator UI Rules

The operator workspace must be fast for a volunteer who opens the app and wants
to present immediately.

Phase 1 UI requirements:

- The whole operator page should fit within one viewport. Use `h-screen`/stable
  app shell sizing. Individual panels, drawers, or result lists may scroll
  internally, but the document itself should not require page-level scrolling.
- The live preview must stay visible while searching, changing modes, and
  reviewing next/previous context.
- The app should not show internal status badges such as `Phase 1`,
  `Quran only`, or `Local queue` in the primary production UI. Beta/dev details
  may live behind a help/info menu if needed.
- Search results should open as a command/dropdown surface instead of consuming
  a large permanent panel.
- Search result rows must support:
  - `Present now`
  - `Add to playlist`
- Use icons plus tooltips for those row actions when it reduces clutter.
- `Enter` presents the focused search result immediately.
- `Shift+Enter` adds the focused search result to the playlist.
- Search result focus must be visible, and the operator must be able to tab
  through options safely.
- Typing a number outside editable fields should focus the search input and
  begin Quran reference search.
- Playlist should live in a drawer or compact panel, not dominate the default
  screen.
- Playlist rows need visible hover states, `cursor-pointer`, and a clear active
  indicator for the item currently live in Playlist Mode.
- All clickable buttons and rows should have hover feedback and pointer cursor.
- Arabic/English visibility should be quick visible controls, such as segmented
  toggles.
- Font size controls should live in a drawer/advanced panel while hotkeys remain
  available.
- Background/text color control can begin as curated look/template presets in
  Phase 1. Full custom theming can wait unless needed for lower-third parity.

Output route requirements:

- `/output` should have no page padding. Output layouts, especially lower-third,
  should be able to sit flush against the viewport edges.
- Hotkeys should work on `/output` so an operator can drive from output mode if
  they choose.
- The output route must default to `Al-Fatihah 1:1` if no prior state exists.
- Live output must not show internal dev/status badges.

Separate presenter route guidance:

- Do not implement or expose a separate `/presenter` route in Phase 1.
- The operator page should provide the needed simple presenter/control
  experience.
- Add a separate stage/presenter route later only if testing shows a clear
  workflow that the operator page cannot satisfy.

## PR Stack

Keep every PR reviewable. Target roughly 10 files or 500 changed lines unless a
phase bootstrap reason is documented in the PR body.

### PR 1: Phase Plan

Branch: `codex/phase-1-plan`

Goal: check in this Phase 1 plan as its own reviewable artifact.

Validation:

- targeted Prettier on this file

### PR 2: Quran Data And Content Adapter

Branch suggestion: `codex/phase-1-quran-data`

Goal: provide a typed Quran lookup/content adapter with Qarai translation
metadata and multi-translation data shape.

Files likely touched:

- `packages/domain/src/index.ts`
- `packages/data/src/quran/*`
- `packages/data/src/index.ts`
- `packages/data/src/index.test.ts`
- `packages/test-utils/src/index.ts`
- `docs/source-import-policy.md` if source notes need an update

Implementation notes:

- Start with enough local fixture data for browser/demo/testing.
- Keep the API shape able to swap in a full imported dataset.
- Search should handle reference terms like `17:80`, surah names, and
  translation text.
- Generated `ContentItem` values should include source citation and translator
  metadata.

Tests:

- lookup by verse key
- search by verse key
- search by surah/title
- search by translation text
- Qarai metadata appears in content/source metadata
- missing verse returns a safe empty/null result

### PR 2A: Full Quran Import

Branch suggestion: `codex/phase-1-quran-import`

Goal: replace starter Quran fixtures in the app with the approved full Quran
import from the existing v2 JSON files while keeping the corpus behind
adapter/loading boundaries.

Implementation notes:

- Store the generated Quran corpus as a local static asset during Phase 1 unless
  a later backend phase introduces a database-backed corpus.
- Do not bundle the full Quran corpus into app JavaScript.
- Keep source and translator metadata in generated content.
- Keep the parser able to reject malformed generated payloads.

Tests:

- generated payload has 114 chapters and 6,236 verses
- Qarai translation metadata survives import
- non-fixture verses are searchable in the app
- broad searches remain bounded for operator usability

### PR 3: Presenter State, Queue, Persistence

Branch suggestion: `codex/phase-1-presenter-state`

Goal: implement queue and settings state with local persistence and invalid
storage recovery.

Files likely touched:

- `packages/domain/src/index.ts`
- `packages/presenter/src/index.ts`
- `apps/web/src/areas/presenter/services/*`
- `apps/web/src/lib/browser-storage.ts`

Implementation notes:

- Queue entries must be mixed-content-ready.
- Do not require every playlist to be permanently saved.
- Use a working session queue for live operation.
- Persist the current session queue locally so booth reloads are safe.
- Future saved playlists/decks can reuse the same entry shape.

Tests:

- add/remove/reorder queue entries
- next/previous boundaries
- selected index survives valid persisted state
- invalid persisted state resets safely
- mixed content entry type can exist without Quran-specific assumptions

### PR 3A: Phase 1 Interaction Model

Branch suggestion: `codex/phase-1-interaction-model`

Goal: implement the corrected v2 parity interaction model before more visual
polish: Browse Mode by default, explicit Playlist Mode, Quran
next/previous navigation, virtual Bismillah, default Fatiha, and keyboard
search behavior.

Implementation notes:

- Add a Quran navigation service with next/previous and search-target resolution.
- Keep virtual Bismillah out of canonical Quran data.
- Track presenter mode separately from queue contents.
- Default fresh state to `Al-Fatihah 1:1`, lower-third mode.
- `Enter` presents the focused search result.
- `Shift+Enter` adds the focused search result to the playlist.
- Typing a number outside editable fields should focus the search input.
- `/output` should render default Fatiha if no state is found.

Tests:

- `17:last -> quran:bismillah:18 -> 18:1`
- `18:1 previous -> quran:bismillah:18`
- `8:last -> 9:1` with no Bismillah
- `1:last -> quran:bismillah:2`
- surah-only `Yasin` resolves to virtual Bismillah
- verse-specific `36:1` resolves to `36:1`
- pure number `36` resolves to Surah 36 start, not global verse 36
- surah-start results rank above text matches
- virtual Bismillah display title is `Surah Yasin`, not `Before Surah Yasin` or
  `36:0`
- Quran ranges such as `36:1-5` are not handled in Phase 1
- virtual Bismillah can be added to a playlist as a virtual presentation item
- Playlist Mode next/previous ignores Browse next/previous
- `Present now` exits Playlist Mode into Browse Mode
- `Add to playlist` does not change current live mode
- fresh `/output` renders `Al-Fatihah 1:1`

### PR 4: Output Renderer Layouts

Branch suggestion: `codex/phase-1-output-layouts`

Goal: render the required output looks from `PresentationFrame`.

Required layouts:

- `lower-third`
- `lower-third-left`
- `full`
- `presenter-left`
- `transparent-key`
- `alert-banner`

Implementation notes:

- Lower third is first-class, not a small variant afterthought.
- Output should be deterministic from frame plus settings.
- Prepared live output must never show loading.
- Text overflow must be visible to the operator or bounded by auto-fit.
- Auto-resize is an operator setting, default on for Phase 1 unless it causes
  visual instability.

Tests:

- render contract per layout
- lower-third includes Arabic, translation, and source metadata
- long text behavior with fixed mode
- long text behavior with bounded-autofit mode
- transparent-key has predictable background behavior

Visual validation:

- screenshot each required layout
- screenshot lower-third over busy/video-like background
- screenshot narrow operator viewport when controls affect output

### PR 5: Operator Workspace And Output Window

Branch suggestion: `codex/phase-1-operator-workspace`

Goal: turn the shell into a usable Quran presentation workflow with an operator
workspace and output route.

Files likely touched:

- `apps/web/src/App.tsx`
- `apps/web/src/areas/presenter/components/*`
- `apps/web/src/areas/presenter/presenter-app.tsx`
- `apps/web/src/areas/presenter/presenter-output.tsx`

Implementation notes:

- Default view should be search-first with live output visible.
- Browse Mode should be the obvious default.
- Queue/playlist should be easy to understand but not dominate the first view.
- Playlist should be in a drawer or compact panel.
- Search results should use a command/dropdown surface with visible focus state.
- The app shell should avoid page-level scroll; keep preview in sight.
- Layout selection should be visual and compact.
- Advanced controls should be grouped.
- Buttons should use icons where the action is familiar.
- Buttons and clickable rows must have hover states and pointer cursor.
- Remove dev/status badges from the primary production UI.
- Use `window.open('/output')` for Phase 1 web output parity.
- Do not expose `/presenter` in Phase 1; add it later only if the simplified
  operator page is not enough.
- Use `BroadcastChannel` when available, with a local same-window fallback for
  tests. Keep it behind a cross-window sync service/hook rather than inline
  component callbacks.

Tests:

- route selector maps paths to operator/output views
- broadcast message reducer ignores self-sent messages
- broadcast hook subscribes once, cleans up listeners, and does not retain stale
  callbacks after state changes
- malformed/unknown broadcast messages are ignored safely
- local fallback path behaves the same as the BroadcastChannel path
- output route can render from hydrated persisted state

Visual validation:

- desktop operator screenshot
- narrow operator screenshot
- output screenshot for lower third
- screenshot proving the operator page does not require page-level scroll at the
  primary booth viewport
- screenshot showing active playlist item state

### PR 6: Hotkeys And Live Controls

Branch suggestion: `codex/phase-1-hotkeys`

Goal: restore the speed of live operation.

Minimum hotkeys:

- `ArrowRight`: next queue item or next verse in browsing mode
- `ArrowLeft`: previous queue item or previous verse in browsing mode
- `Enter`: present focused search result when search results are open
- `Shift+Enter`: add focused search result to playlist when search results are
  open
- `Alt+Q`: Arabic size up
- `Alt+W`: Arabic size down
- `Alt+E`: translation size up
- `Alt+R`: translation size down
- `Shift+Q`: toggle Arabic
- `Shift+E`: toggle translation
- `f`: open or focus output/fullscreen path if practical

Implementation notes:

- Do not require hotkeys to work while typing in search/input fields unless the
  key is explicitly global and safe.
- Search is not available in output mode; output mode should support navigation
  and display hotkeys only.
- Keep hotkey definitions discoverable in code and UI help later, but do not
  clutter the main UI with a shortcut tutorial.

Tests:

- hotkey reducer/unit tests for every action
- input focus does not accidentally navigate
- number typing outside editable controls focuses search
- number typing in output mode does not search
- output route accepts next/previous hotkeys
- next/previous updates selected queue item in Playlist Mode
- next/previous updates the active source item in Browse Mode

Manual validation:

- run a short queue without mouse clicks

### PR 7: Phase 1 Demo Polish And Evidence

Branch suggestion: `codex/phase-1-demo-polish`

Goal: make the parity demo reviewable and ready for user approval.

Tasks:

- run `pnpm verify`
- run `pnpm mock-run:phase1`
- capture browser screenshots
- include screenshots in chat
- include GitHub-attached screenshots in design-changing PR bodies when ready
- document remaining gaps
- ensure no routine screenshot files are committed
- keep all PRs draft until the user reviews

## Temporary Playlist Decision

Use two concepts:

- Session Queue: the live working list for tonight. Always exists locally and
  persists across reloads.
- Saved Playlist/Deck: future named content set in personal/workspace library.

Phase 1 only needs Session Queue. The data shape must allow a future queue item
to point at a saved Quran verse, hadith, dua line, announcement, or a slide from
a saved marshiya/noha deck.

Session Queue does not mean the whole app is always in Playlist Mode. The queue
is available as a drawer/working list. Playlist Mode begins only when the
operator explicitly presents/selects a queue item. This preserves the v2 Quran
browsing workflow where next/previous can move through Quran verses without a
prepared playlist.

## Success Criteria

Phase 1 is complete only when all of these are true:

- operator can search Quran content by reference and text
- operator can present a focused search result immediately with `Enter`
- operator can add a focused search result to the playlist with `Shift+Enter`
- operator can use Browse Mode by default without creating a playlist
- Browse Mode next/previous rolls across surah boundaries for Quran content
- Browse Mode shows virtual Bismillah before new surahs except Surah 1 and
  Surah 9
- surah-only search starts at virtual Bismillah when applicable
- verse-specific search starts at the exact verse
- operator can add verses to a playlist drawer
- operator can explicitly enter Playlist Mode by selecting a playlist item
- active playlist item is visually indicated
- Playlist Mode next/previous moves through playlist entries only
- output route renders lower-third, lower-third-left, full, presenter-left, and
  transparent/keyable-style layouts
- operator UI shows current mode plus previous/next context
- fresh app state and direct `/output` route render `Al-Fatihah 1:1`
- operator page has no page-level scrolling at the primary booth viewport
- search results use a focused command/dropdown surface rather than a large
  permanent result panel
- Arabic/English visibility controls are available without opening a deep
  settings flow
- font size controls exist in a drawer/advanced panel and hotkeys still work
- hotkeys can move through a short prepared queue
- hotkeys can move through Browse Mode and work from `/output`
- local reload keeps queue, selected layout, and display settings
- invalid local state fails safely
- no live output loading state appears after content is prepared
- lower third remains readable over busy/video-like backgrounds
- Phase 1 mock run passes and produces temporary screenshot/report evidence
- `pnpm verify` passes on every PR
- design-changing PRs include visible screenshot evidence in the PR body or stay
  draft with screenshots shown in the Codex session
- no routine review screenshots are committed to the repo

## Testing Requirements

Every implementation PR must include:

- unit tests for changed package behavior
- app-level tests for reducers/services when React UI depends on them
- `pnpm verify`
- phase-specific mock run when one exists, such as `pnpm mock-run:phase1`
- browser validation for visible changes
- screenshots shown in chat for design changes

Use browser screenshots as a quality gate, not decoration. Check for:

- clipping
- horizontal overflow
- overlapping Arabic and translation lines
- lower-third readability over bright/dark/busy backgrounds
- excessive visual clutter in the operator workspace
- text fitting behavior when content is long

## Review Gate

Do not merge any Phase 1 PRs while the user is asleep.

All PRs stay draft until the user reviews. The agent may:

- create stacked branches
- commit implementation work
- push draft PRs
- update PR bodies
- run tests
- capture and share screenshots

The agent must not:

- merge PRs
- cut over `wilayahpresenter.com`
- delete old deployments
- add cost-bearing providers
- enable AI
- publish religious content publicly

## Remaining User Questions

These do not block autonomous Phase 1 implementation, but they should be
answered before production cutover:

- Should the output window auto-open on `Present`, or should the operator
  explicitly open it?
- Which visual direction feels better after the Phase 1 screenshots: warmer
  paper/surface, cleaner white, or darker broadcast-console accents?

## User Decisions Captured

- Full Quran import is approved from the existing v2 Quran JSON files.
- The output window should update instantly from operator changes; explicit
  preview/staging can come later.
- Oversized output should use both bounded auto-shrink and an operator-facing
  warning when content is still risky.
- Auto-shrink should be easy to turn on and off.
- Search results should offer both `Add to queue` and `Present now`.
- `Enter` on the focused search result should present immediately.
- `Shift+Enter` on the focused search result should add it to the playlist.
- Search result focus state must be clear enough for keyboard operation.
- Browse Mode is the default; Playlist Mode is explicit.
- `Present now` exits Playlist Mode into Browse Mode.
- `Add to playlist` does not change the current live mode.
- Playlist next/previous previews only playlist items.
- Future deck items should advance internal deck slides before moving to the
  next playlist item.
- Fresh app state and direct `/output` state should default to `Al-Fatihah 1:1`
  in lower-third mode.
- Surah boundary navigation rolls to the next surah.
- Virtual Bismillah appears before every new surah except Surah 1 and Surah 9.
- Virtual Bismillah should display as the surah name, such as `Surah Yasin`,
  rather than `Before Surah Yasin` or `36:0`.
- Surah-only search, such as `Yasin`, starts at virtual Bismillah when
  applicable; verse-specific search starts at the exact verse.
- Pure number search, such as `36`, means Surah 36.
- Surah-start search results should rank above text matches.
- Quran ranges are deferred; future AI or playlist tooling may turn ranges into
  prepared playlist entries.
- Virtual Bismillah can be added to playlists as a virtual presentation item.
- Output mode has navigation/display hotkeys only, not search.
- A separate `/presenter` route is removed from Phase 1 and can be added later
  if needed.
- Visible Arabic and translation font controls should live in a drawer or
  advanced panel, with hotkeys still supported for live operation.
- Phase 1 layout set remains: lower third, lower-third-left, full,
  presenter-left, transparent-key, and alert-banner.
- Playlist can live in a drawer.

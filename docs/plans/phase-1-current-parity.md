# Phase 1: Current Parity

Status: ready for autonomous implementation  
Owner scope: personal project  
Date: 2026-06-20  
Parent branch: `codex/design-system-foundation`

## Goal

Rebuild the core Wilayah Presenter workflow so a mosque can run a normal Quran
overlay program on v3 without losing the behaviors that made v2 useful.

Phase 1 is about trust and buy-in. It proves the new architecture can do the old
job cleanly before we add accounts, hadith, duas, ziyarat, marshiya/noha/matam
deck building, public publishing, AI, or the Tauri desktop shell.

## Product Boundary

Wilayah Presenter is not replacing OBS or PowerPoint. It is a fast contextual
overlay tool for mosque programs: search, queue, present, and keep the audience
able to follow along.

The Phase 1 app should feel modern and guided, not like a dense control booth.
The primary path is:

```text
Search -> choose content -> add to queue -> present -> next/previous
```

Power controls still exist, but they should sit behind calm panels, menus, or
obvious icon controls rather than overwhelming new volunteers.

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
- playlist/queue mode
- mixed-content-ready playlist entry model, even if Phase 1 ships Quran first
- hotkey navigation
- lower third
- lower-third-left
- full output
- presenter-left output
- second-screen/presenter-view style control in web windows
- local persistence for booth settings and prepared queue
- operator-controlled bounded auto-resize when content is too large
- no loading state on the live output once something is sent live

V3 does not need to migrate old v2 localStorage settings. Fresh v3 storage is
acceptable.

## Old App Findings

The v2 app keeps most behavior in React hooks:

- `useHotkeyHandler.ts` owns font size, toggle, and next/previous hotkeys.
- `hooksProvider.tsx` stores settings, current verse number, playlist, and a
  random broadcaster window id.
- `broadcastHandlerHook.ts` uses a shared broadcast channel to sync verse,
  playlist, and settings changes across windows.
- `Toolbar.tsx` opens `/presenter` in a new window.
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

## Architecture Decisions

### App Route Shape

Use client-side routes selected from `window.location.pathname` during Phase 1:

- `/` for the operator workspace
- `/output` for live output
- `/presenter` for presenter view

Why: React Router is not necessary for the first small route set, and keeping
the router local avoids adding dependency weight. Revisit when we add nested
libraries, account pages, or protected routes.

### State Shape

Create an app-level presenter store/service in `apps/web/src/areas/presenter`.

It should own:

- selected content id
- queue entries
- active queue index
- selected output look
- display settings
- search term/result state
- second-window broadcast messages

Why: state is app-specific, but domain and renderer rules must stay package
owned. This keeps React components thin without prematurely adding Redux,
Zustand, or server state libraries.

### Cross-Window Sync

Treat cross-window sync as a reliability feature, not a small browser API call.
`BroadcastChannel` can create stale-callback, duplicate-listener,
self-echo-loop, tab-close, and hydration-order bugs if it is wired directly in
components.

Phase 1 product decision: live output and presenter windows should update
instantly when the operator changes the live queue item or display settings.
Later, an explicit preview mode can allow the operator to inspect content
without pushing it live.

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

### PR 5: Operator Workspace And Presenter Windows

Branch suggestion: `codex/phase-1-operator-workspace`

Goal: turn the shell into a usable Quran presentation workflow with operator,
output, and presenter views.

Files likely touched:

- `apps/web/src/App.tsx`
- `apps/web/src/areas/presenter/components/*`
- `apps/web/src/areas/presenter/presenter-app.tsx`
- `apps/web/src/areas/presenter/presenter-output.tsx`
- `apps/web/src/areas/presenter/presenter-stage-view.tsx`

Implementation notes:

- Default view should be search-first with live output visible.
- Queue should be easy to understand but not dominate the first view.
- Layout selection should be visual and compact.
- Advanced controls should be grouped.
- Buttons should use icons where the action is familiar.
- Use `window.open('/output')` and `window.open('/presenter')` for Phase 1 web
  multi-window parity.
- Use `BroadcastChannel` when available, with a local same-window fallback for
  tests. Keep it behind a cross-window sync service/hook rather than inline
  component callbacks.

Tests:

- route selector maps paths to operator/output/presenter views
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
- presenter view screenshot

### PR 6: Hotkeys And Live Controls

Branch suggestion: `codex/phase-1-hotkeys`

Goal: restore the speed of live operation.

Minimum hotkeys:

- `ArrowRight`: next queue item or next verse in browsing mode
- `ArrowLeft`: previous queue item or previous verse in browsing mode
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
- Keep hotkey definitions discoverable in code and UI help later, but do not
  clutter the main UI with a shortcut tutorial.

Tests:

- hotkey reducer/unit tests for every action
- input focus does not accidentally navigate
- next/previous updates selected queue item

Manual validation:

- run a short queue without mouse clicks

### PR 7: Phase 1 Demo Polish And Evidence

Branch suggestion: `codex/phase-1-demo-polish`

Goal: make the parity demo reviewable and ready for user approval.

Tasks:

- run `pnpm verify`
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

## Success Criteria

Phase 1 is complete only when all of these are true:

- operator can search Quran content by reference and text
- operator can add verses to a queue
- operator can present current queue item
- output route renders lower-third, lower-third-left, full, presenter-left, and
  transparent/keyable-style layouts
- presenter route shows current/next context
- hotkeys can move through a short prepared queue
- local reload keeps queue, selected layout, and display settings
- invalid local state fails safely
- no live output loading state appears after content is prepared
- lower third remains readable over busy/video-like backgrounds
- `pnpm verify` passes on every PR
- design-changing PRs include visible screenshot evidence in the PR body or stay
  draft with screenshots shown in the Codex session
- no routine review screenshots are committed to the repo

## Testing Requirements

Every implementation PR must include:

- unit tests for changed package behavior
- app-level tests for reducers/services when React UI depends on them
- `pnpm verify`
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

- Should output windows auto-open on `Present`, or should the operator explicitly
  open output/presenter windows?
- Which visual direction feels better after the Phase 1 screenshots: warmer
  paper/surface, cleaner white, or darker broadcast-console accents?

## User Decisions Captured

- Full Quran import is approved from the existing v2 Quran JSON files.
- Live output and presenter windows should update instantly from operator
  changes; explicit preview/staging can come later.
- Oversized output should use both bounded auto-shrink and an operator-facing
  warning when content is still risky.
- Auto-shrink should be easy to turn on and off.
- Search results should offer both `Add to queue` and `Present now`.
- Visible Arabic and translation font controls should live in a drawer or
  advanced panel, with hotkeys still supported for live operation.
- Phase 1 layout set remains: lower third, lower-third-left, full,
  presenter-left, transparent-key, and alert-banner.

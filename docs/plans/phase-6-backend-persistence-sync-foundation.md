# Phase 6: Backend Persistence And Sync Foundation

Status: implemented and locally validated
Owner scope: personal open-source project
Last updated: 2026-06-24

## Goal

Broaden the validated Phase 5.2 Supabase path into a durable personal cloud and
offline-readiness foundation.

By the end of this phase, Wilayah Presenter should be able to treat the backend
as the preferred source for approved public corpus reads and signed-in personal
library records, while live presentation remains usable when the network is slow
or unavailable.

This is not the full workspace-sharing product. It is the layer that makes later
workspace sharing, richer corpus imports, display-template persistence, and
desktop/Tauri offline work possible without rewriting the presenter UI.

## Product Decisions

- Live presentation must never block on a first-time network request.
- The backend can become the preferred source for approved public corpus data,
  but a local/static fallback must remain available for first paint, failed
  network reads, and incomplete beta data.
- Offline readiness starts with app-owned data caches and explicit sync status.
  It does not start with a service worker, full app-shell offline mode, or a
  desktop-specific storage API.
- Signed-out guests can continue to browse and present temporary content.
- Signed-out guests can submit feedback to a write-only backend queue, but the
  private feedback queue is not readable from browser clients.
- Signed-in personal libraries remain the cloud-save target. Mosque workspaces,
  approvals, invitations, and public publishing remain deferred.
- Existing local development data still does not require migration unless a
  later beta creates valuable guest-local saved records.
- Corpus cache invalidation must be data-driven through a manifest or version
  record, not hardcoded in React components.
- Conflicts should fail recoverably. The first implementation should prefer
  duplicate-on-conflict or explicit overwrite prompts over silent merges.

## Why This Phase Exists

Phase 5.2 proved the minimum backend path:

- Supabase browser configuration
- email magic link auth
- public corpus reads
- signed-out write blocking
- signed-in announcement and recitation save/load/delete
- local/static corpus fallback

The next pressure is reliability rather than feature breadth. Operators need the
app to keep working during a live program, and beta users need to understand
whether data is local, cloud-backed, synced, stale, or unavailable.

## Non-Goals

- No mosque workspace/org model.
- No public publishing or moderation queue UI.
- No platform super-admin console.
- No AI parsing, embeddings, or contextual recommendation engine.
- No full app-shell service worker/offline install flow.
- No desktop/Tauri storage dependency.
- No general import/admin workflow for unreviewed corpus sources.
- No cloud playlist collaboration between users.
- No automatic merge system for complex conflicting edits.

## Architecture Decisions

### Backend And Cache Stay Behind Adapters

Decision: React components must continue to call application hooks/services, not
Supabase, IndexedDB, Cache Storage, service workers, or future Tauri APIs
directly.

- Why: the presenter UI should not care whether a record came from Supabase,
  memory, IndexedDB, static fixtures, or a future desktop cache.
- Tradeoff: each data surface needs a small repository boundary before UI work.
- Consequence: Phase 6 should add repository/cache contracts first, then wire
  UI status from those contracts.

### Online Corpus Is Preferred, Not Exclusive

Decision: approved backend corpus reads become preferred when configured and
healthy, while static/local corpus remains a fallback.

- Why: moving corpus online supports beta repair, future expansion, and smaller
  app bundles, but live operation cannot depend on network availability.
- Tradeoff: search/read code needs provenance and fallback behavior.
- Consequence: corpus adapters should return enough metadata to distinguish
  `backend`, `cache`, and `static` results for diagnostics and future UI status.

### Add A Corpus Manifest Before Broad Caching

Decision: backend corpus cache hydration should be driven by a small manifest
record before caching large result sets.

The manifest should eventually answer:

- corpus dataset version
- included sources and works
- generated/updated timestamp
- row counts by work/source kind
- optional checksum or content revision
- minimum app schema version

- Why: offline caching needs a stable way to know whether local data is fresh,
  stale, partial, or incompatible.
- Tradeoff: this adds one schema/API step before aggressive caching.
- Consequence: cache invalidation is explicit and testable instead of being tied
  to deploy time or localStorage keys.

### Browser Cache First, Service Worker Later

Decision: Phase 6 should start with an app-owned data cache adapter, likely
IndexedDB through a small wrapper, and defer service worker/app-shell offline
until the data semantics are stable.

- Why: service workers add deployment and invalidation complexity. The immediate
  risk is data availability and sync clarity, not installing the whole app for
  offline launch.
- Tradeoff: the app may still need an initial network-served shell in this
  phase.
- Consequence: the cache boundary should be portable to a future service worker
  or Tauri storage layer without changing presenter components.

### Sync Status Is Product State

Decision: cloud-backed personal records should expose sync state to the app
model instead of hiding all failures in console logs.

Initial statuses:

- `local-only`
- `syncing`
- `synced`
- `stale`
- `conflict`
- `error`

- Why: operators need to know whether a saved item is safe across devices.
- Tradeoff: UI has to show a small amount of data-status state.
- Consequence: repository methods should return domain records plus sync
  metadata, not raw provider rows.

## Data Scope

### Public Corpus

Phase 6 may add backend/cache support for:

- corpus manifest/version metadata
- backend-preferred search and item lookup
- local cache hydration for approved public corpus rows
- row counts and source coverage diagnostics
- provenance for whether a result came from backend, cache, or static fallback

The corpus should remain approved/read-only from the presenter UI.

### Personal Library

Phase 6 may broaden signed-in personal saves to:

- saved announcements
- saved recitation sets
- playlists
- display-template preferences
- display-template variants or user-owned copies, if the shape is stable

Playlists and display templates should only enter this phase after
announcements and recitations remain stable under backend smoke tests.

### Feedback Intake

Phase 6 may finish the deferred remote feedback destination from Phase 2.5 by:

- inserting bug reports and product feedback into `feedback_reports`
- allowing signed-out and signed-in submissions from the browser with the
  publishable key only
- keeping the queue write-only for browser clients
- falling back to local storage when cloud submission is unavailable

Feedback payloads should remain small and privacy-conscious. Do not attach live
religious/presentation text, screenshots, or provider secrets automatically.

### Offline Cache

The first cache should store app-owned records only:

- corpus manifest
- approved public corpus rows needed for search/browse fallback
- signed-in personal records already loaded by the user
- sync metadata needed to render status and recover from failures

Do not store provider secrets, service-role keys, database URLs, or raw auth
tokens outside Supabase's own browser auth storage.

## PR Atoms

### U1. Phase Plan And Status Vocabulary

- **Goal:** Check in this plan and add a shared vocabulary for online, cached,
  static fallback, and sync statuses.
- **Branch:** `codex/phase-6-sync-foundation-plan`
- **Dependencies:** Phase 5.2 validation branch.
- **Files:** this plan, `docs/master-plan.md`, `docs/plans/README.md`, and
  possibly `docs/architecture.md`.
- **Verification:** docs review and no code changes.

### U2. Corpus Manifest Contract

- **Goal:** Add typed manifest/domain contracts for backend corpus coverage and
  cache invalidation without changing runtime behavior.
- **Dependencies:** U1.
- **Files:** data/domain package contracts and focused tests.
- **Verification:** typecheck and tests for manifest parsing, stale detection,
  and unsupported schema handling.

### U3. Corpus Cache Repository Boundary

- **Goal:** Add a browser-safe cache repository interface and an in-memory test
  implementation before choosing IndexedDB details.
- **Dependencies:** U2.
- **Verification:** tests for cache hits, misses, stale manifest behavior, and
  fallback ordering.

### U4. IndexedDB Corpus Cache Adapter

- **Goal:** Add the first browser cache adapter behind the repository boundary.
- **Dependencies:** U3.
- **Verification:** unit tests with a fake IndexedDB/storage adapter where
  practical; browser smoke that confirms app load still works with empty,
  hydrated, and stale cache states.

### U5. Backend-Preferred Corpus Reads With Cache Fallback

- **Goal:** Route search and item lookup through backend, cache, then static
  fallback in that order when Supabase is configured.
- **Dependencies:** U2, U3, U4.
- **Verification:** search and direct lookup tests for backend success, backend
  failure, cache hit, stale cache, and static fallback. Browser smoke should
  confirm search remains usable when backend requests fail.

### U6. Personal Library Sync Status

- **Goal:** Add sync-status metadata to saved announcements and recitation sets.
- **Dependencies:** Phase 5.2 saved records; U1 status vocabulary.
- **Verification:** signed-in save/update/delete tests expose `synced`; simulated
  failures expose `error`; signed-out temporary presentation remains available.

### U7. Playlist And Display Template Persistence Spike

- **Goal:** Add backend-compatible contracts for personal playlists and display
  template preferences without introducing workspaces.
- **Dependencies:** U6.
- **Verification:** tests prove playlists can reference corpus items, saved
  announcements, recitation slides, and display-template ids without leaking
  workspace assumptions.

### U8. Phase 6 Mock Run

- **Goal:** Make online/cached/fallback behavior repeatable before Phase 7.
- **Dependencies:** U5, U6, U7 as available.
- **Verification:** add a repeatable mock/smoke run that covers backend corpus
  reads, cache fallback, signed-in personal save status, and local/static
  fallback. Browser screenshots should include any new visible sync/offline
  status.

### U9. Feedback Backend Intake

- **Goal:** Send in-app bug reports and product feedback to the backend when
  configured, with local fallback and write-only browser access.
- **Dependencies:** Phase 5.2 Supabase setup.
- **Verification:** feedback provider tests, backend smoke for write-only
  signed-out submission, and browser smoke that confirms submit failure does
  not affect presenting.

## Success Criteria

- Backend corpus reads are preferred when configured and healthy.
- Feedback/bug reports submit to a private backend queue when configured and
  fall back locally if cloud delivery fails.
- Local/static fallback still works when backend reads fail.
- Corpus cache freshness is driven by manifest/version metadata.
- Cache code is behind repository/adapters, not React components.
- Signed-in personal records expose sync status.
- Playlists and display-template persistence have backend-compatible contracts
  before broad UI expansion.
- No provider secrets are stored in app-owned caches.
- Existing Phase 5.2 backend smoke still passes.

## Implementation Summary

Implemented in the Phase 6 continuation stack:

- `@wilayah/data/browser` exposes browser-safe data contracts without exporting
  seed/import/server-only helpers into the Vite runtime.
- Corpus manifest, data-origin, sync-status, and cache repository contracts are
  covered by focused tests.
- IndexedDB stores approved public corpus cache snapshots behind a repository
  boundary.
- Presenter search prefers Supabase corpus rows when configured, then a fresh
  browser cache, then static review fixtures.
- Recently discovered approved corpus items are remembered in presenter storage
  so the operator window and `/output` route can resolve backend/cache-discovered
  content ids after search, present-now, playlist add, and Browse handoff.
- Saved announcements and recitation sets expose sync status in the app model
  and visible saved-record rows.
- Playlist and display-template preference records have backend-compatible
  personal-library contracts without adding workspace sharing.
- `pnpm mock-run:phase6` covers cache/fallback contracts, personal sync
  contracts, presenter corpus cache resolution, and the existing Phase 5.2
  backend smoke.

## Deferred After Phase 6

- Full online-only corpus mode remains deferred. Static/local fallback is still
  intentional for live reliability.
- Backend hydration of an entire work/sequence by work id remains a follow-up
  slice. Phase 6 makes searched corpus items resolvable, but it does not fetch a
  whole online work sequence for Browse previous/next.
- Cloud playlist and display-template save/load UI remains deferred; this phase
  only adds backend-compatible contracts.
- Read-only maintainer corpus inspection moves to Phase 6.1 so the backend
  corpus can be reviewed without pulling in full Phase 7 admin/publishing.
- Service-worker app-shell offline, Tauri-specific offline storage, workspace
  sharing, moderation, publishing, and admin surfaces remain out of scope.

## Risks

- Offline scope can expand quickly into full desktop/app-shell work.
  Keep this phase focused on data availability and sync semantics.
- IndexedDB implementation details can leak into React hooks.
  Add repository contracts first and keep UI status provider-agnostic.
- Backend corpus can accidentally become an import/admin phase.
  Keep public corpus approved/read-only until moderation/admin tooling is
  planned.
- Large corpus cache hydration can slow startup.
  Hydrate incrementally and keep first paint static/local where needed.
- Conflict handling can become too complex too early.
  Start with explicit duplicate/overwrite behavior and visible status.

## User Alignment Checkpoint

Resolved by user direction on 2026-06-23: proceed autonomously toward Phase 6,
make smart bounded decisions, do not merge, and only stop for critical questions.

Implementation defaults:

1. Add browser data cache contracts before service-worker work.
2. Prefer backend corpus for the approved mirror while keeping import/admin
   expansion separate.
3. Defer guest-local saved drafts unless beta feedback proves they are needed
   before accounts.
4. Use duplicate-on-conflict or explicit overwrite prompts; do not silently merge.
5. Start persistence expansion with playlists unless repeated visual setup makes
   display-template preferences the sharper beta blocker.

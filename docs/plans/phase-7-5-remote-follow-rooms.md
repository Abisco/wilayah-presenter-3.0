# Phase 7.5: Remote Follow Rooms

Status: follow-room contracts, UI, realtime adapters, and the multi-client
closeout smoke shipped (linked Supabase check is now explicit behind
`WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK=1`); audience-view UX hardening remains
Owner scope: personal open-source project
Last updated: 2026-06-30

## Goal

Let an operator create a short-lived audience follow room so people in the room
can join from phones or another computer, follow the live presented content, and
optionally scrub through the audience-visible nearby/prepared items when the
operator allows it, without controlling the presentation.

This is the Wilayah Presenter equivalent of a Kahoot-style room code, but for
read-only majlis/service follow-along.

## Product Shape

The existing `Present` action should become a small action group:

- `Open local output`: current `/output` behavior for projector/OBS/second screen.
- `Start follow room`: creates a remote follow room, shows a code, and gives the
  operator a QR/link for `/follow`.

Audience users visit `/follow`, enter the room code, and land in a mobile-first
reader view:

- when live, the page follows the operator's current item
- when audience navigation is enabled and the audience user scrubs, the page
  enters a local "browsing" state
- `Go live` returns a scrubbed audience user to the operator's current item
- when audience navigation is disabled, the page shows only the current live
  item and does not expose upcoming items, previous items, scrub controls, or a
  detached browsing state
- the audience strip can show current, previous, next, and prepared upcoming
  content only when that content is explicitly audience-visible and operator
  settings allow audience navigation

The preview strip introduced for the operator preview is a useful model for this
surface. The follow page should reuse the same bounded-window idea, but it must
read from a room snapshot rather than directly from private operator state.

## Scope

### Must Ship

- Domain contracts for follow rooms, room status, audience-visible snapshots,
  room-state revisions, and join-code validation.
- Supabase schema and RLS for follow rooms and room snapshots.
- Realtime adapter boundary for publishing operator state changes and consuming
  audience room updates.
- Operator UI for `Start follow room`, room code, QR/link, copy link, and end
  room.
- Operator control for the audience navigation mode:
  - `live_only`: followers see only the current live item and cannot detach
  - `browse_allowed`: followers may scrub through audience-visible nearby or
    prepared items and return live
- `/follow` join page for entering a code.
- `/follow/:roomCode` or equivalent route for read-only live follow mode.
- Audience "scrub away" and `Go live` behavior when navigation is enabled.
- Bounded preview-strip data model that can represent:
  - source-browse neighbors
  - playlist entries
  - Program section entries when Programs are active
- Multi-client browser smoke proving:
  - operator starts a room
  - follower joins
  - operator changes live content
  - follower updates
  - follower scrubs away when navigation is enabled
  - follower returns live when navigation is enabled
  - follower cannot see upcoming items or detach when navigation is disabled

### Must Not Ship

- No audience control of the live operator state.
- No anonymous write access beyond joining/reading a room snapshot.
- No public publishing or moderation shortcut.
- No workspace library browsing through a room code.
- No upcoming/previous content exposure when the operator sets the room to
  live-only mode.
- No full chat, Q&A, polling, attendance, donation, or analytics product.
- No service-worker or Tauri-specific offline dependency.
- No direct Supabase calls from React components.
- No service-role key in browser code.

## Architecture Decisions

### Audience Rooms Are Projections

Decision: a follow room exposes an audience-visible projection of the operator's
current presentation state, not the raw `PresenterSessionState`.

- Why: operator state may include private workspace drafts, local-only items,
  unpublished source metadata, and future controls that should never be granted
  by a short room code.
- Tradeoff: the operator publish path needs explicit snapshot-building logic
  instead of broadcasting all state directly.
- Consequence: `/follow` reads room snapshots and room state revisions. It does
  not read private playlist/program tables unless RLS and the snapshot explicitly
  allow that content.
- Revisit trigger: the project adds authenticated audience accounts with
  explicit workspace memberships and per-user entitlements.

### Room Codes Are Not Permissions

Decision: a short room code grants access only to the active audience snapshot
for that room.

- Why: users may share codes publicly, and mosque operators need predictable
  privacy behavior.
- Tradeoff: audience users may not be able to browse every prepared private item
  unless the operator exposes it in the snapshot.
- Consequence: code-based reads must be limited to minimal room state,
  audience-visible content cards, and sanitized presentation payloads.
- Revisit trigger: beta mosques request authenticated-only rooms or attendee
  identity features.

### Realtime Sits Behind An Adapter

Decision: Supabase Realtime, polling, or any future websocket transport must sit
behind a `FollowRoomRealtimeRepository` or equivalent service boundary.

- Why: the app should not couple React components directly to Supabase channel
  details, and desktop/offline work may need a different transport later.
- Tradeoff: initial implementation needs more plumbing than a direct channel
  subscription.
- Consequence: operator and audience UI consume repository/service contracts,
  while tests can use in-memory fakes.
- Revisit trigger: the project moves to a dedicated server/API layer.

### Operator Owns Audience Navigation

Decision: each room has an operator-controlled audience navigation mode.

- Why: some programs should let attendees look ahead or catch up, while others
  should keep everyone on the current presented item only.
- Tradeoff: the follow UI needs two states instead of a single reusable scrubber.
- Consequence: snapshot builders must omit strip items and upcoming/previous
  metadata in `live_only` mode, and `/follow` must not expose `Go live` or
  detached-browse controls when detaching is disabled.
- Revisit trigger: beta mosques want per-section or per-content navigation
  rules instead of one room-level mode.

### The Follow Strip Reuses Preview-Strip Semantics

Decision: the audience follow view should reuse the same bounded-window strip
semantics as the operator preview strip.

- Why: both surfaces answer the same question: "where am I, what is nearby, and
  how do I return to live?"
- Tradeoff: the shared contract must avoid operator-only concepts such as direct
  playlist mutation, and the follow surface must be able to hide the strip
  entirely in live-only rooms.
- Consequence: extract the preview-strip builder into a reusable presenter/follow
  contract when Phase 7.5 starts, rather than duplicating a second navigation UI.
  The shared contract must support a current-only snapshot.
- Revisit trigger: audience users need a substantially different reader model,
  such as per-user bookmarks, tafsir notes, or long-form source browsing.

## Data Model

Phase 7.5 should add backend-compatible tables/contracts similar to:

- `follow_rooms`
  - id
  - workspace_id
  - program_id
  - created_by
  - room_code_hash or secure code lookup
  - status: `active`, `ended`, `expired`
  - audience_navigation_mode: `live_only`, `browse_allowed`
  - expires_at
  - ended_at
  - created_at / updated_at
- `follow_room_state`
  - room_id
  - revision
  - current_content_id
  - presenter_mode: `source_browse`, `playlist`, `program`
  - current_playlist_entry_id
  - current_program_section_id
  - current_program_entry_id
  - updated_by
  - updated_at
- `follow_room_snapshots`
  - room_id
  - revision
  - current item payload
  - preview-strip item payloads
  - allowed source window metadata
  - generated_at
- `follow_room_events`
  - room lifecycle and operator publish events for audit/debugging

The exact schema can be simplified in implementation, but the important boundary
is that audience clients read snapshots, not private operator tables.

## RLS And Security

- Workspace admins/editors can create rooms for their workspace when they have
  Program/presentation permissions.
- Personal users can create personal rooms when authenticated.
- Guest-local rooms are deferred unless there is a server-backed anonymous-room
  design.
- Room-code readers can read active room snapshots only.
- Room-code readers cannot read workspace memberships, private libraries,
  feedback queues, admin tables, or raw Programs.
- Live-only room snapshots contain only the current live item payload and omit
  preview-strip, upcoming, previous, and source-window metadata.
- Room codes should expire and should be hard to guess.
- Ending a room stops new snapshot reads and realtime updates.
- Browser code uses publishable-key clients only.

## UX Notes

### Operator

- `Present` remains the fast path for local output.
- A small adjacent menu opens secondary presentation actions.
- `Start follow room` opens a modal/sheet with:
  - room code
  - QR code
  - copy link
  - audience navigation mode
  - room status
  - end room
- The operator should see whether a follow room is active, but attendee counts
  are optional and should not block the first slice.

### Audience

- `/follow` should be mobile-first and low clutter.
- Joining requires only a code.
- The current live content is visually primary.
- In live-only rooms, the current live content is the only content shown and the
  audience cannot detach.
- In browse-allowed rooms, the strip shows nearby/upcoming audience-visible
  items.
- When a browse-allowed user scrubs away, show a clear `Go live` action.
- Audience display preferences such as text size or translation visibility can
  be local-only follow-up work; they should not mutate room state.

## PR Atoms

### U1. Phase 7.5 Plan

- **Goal:** Check in this plan and roadmap links.
- **Parent:** Phase 7 closeout.
- **Verification:** docs formatting and review.

### U2. Follow Room Domain Contracts

- **Goal:** Add room, audience navigation mode, room state, snapshot, strip item,
  and join-code contracts.
- **Verification:** unit tests for room lifecycle, snapshot sanitization, and
  live-only vs scrubbed audience state.

### U3. Supabase Schema And Repositories

- **Goal:** Add follow room tables, RLS policies, room repositories, and realtime
  adapter boundaries.
- **Verification:** migration push/dry-run, RLS smoke for operator vs room-code
  reader, repository tests.

Current slice:

- Start with a provider-neutral cloud repository contract and in-memory
  implementation before Supabase migrations.
- The repository boundary distinguishes operator writes from room-code audience
  reads.
- Audience reads return only sanitized snapshots and explicit denied states
  (`invalid_code`, `not_found`, `no_snapshot`, `ended`, `expired`).
- Snapshot publishing rejects stale revisions and mismatches between room state
  and audience-visible payloads.
- Supabase table/RLS migration is being added as the next schema-only U3 slice.
- Supabase realtime channel implementation remains a follow-up U3 slice after
  schema review.

Decision: land repository semantics before the database migration.

- Why: room-code security and live-only sanitization are easier to review in
  pure tests before provider details enter the diff.
- Tradeoff: this PR does not create tables or prove Supabase RLS yet.
- Consequence: the Supabase adapter should implement this contract rather than
  exposing raw follow-room rows to UI components.

Decision: anonymous room-code reads should use a narrow RPC that accepts a room
code hash, not direct table grants.

- Why: room codes should grant only the active audience snapshot, not raw room,
  workspace, Program, membership, or event rows.
- Tradeoff: the browser adapter must hash the human room code before lookup.
- Consequence: `follow_rooms`, `follow_room_state`, `follow_room_snapshots`, and
  `follow_room_events` stay authenticated-only tables; `/follow` reads through
  `read_follow_room_snapshot_by_code` with a lowercase hex digest.

Decision: program-backed follow rooms must keep `workspace_id` aligned with the
Program workspace below the RLS layer.

- Why: service-role scripts and future maintenance jobs should not be able to
  create audience-visible cross-workspace room associations accidentally.
- Tradeoff: the migration adds a small trigger in addition to the normal insert
  policy.
- Consequence: adapters can rely on `program_id` and `workspace_id` being a
  consistent pair whenever a room is tied to a Program.

Decision: live state writes should require an active, unexpired room while
operator reads stay available after a room ends.

- Why: ended and expired rooms are terminal for followers, but maintainers still
  need to inspect room state and audit events.
- Tradeoff: cleanup or support jobs that need to mutate expired rooms should run
  through trusted service-role paths, not normal operator RLS.
- Consequence: `can_manage_active_follow_room` is the write helper for state,
  snapshots, and events; room updates can keep the room active/unexpired or mark
  it ended; `can_read_follow_room_operator_state` remains broader.

Decision: successful snapshot publishes refresh the room expiry window.

- Why: an actively used room should not die mid-program, but abandoned rooms
  should stop being readable without a separate cleanup service.
- Tradeoff: the publish RPC owns a little room lifecycle state in addition to
  state/snapshot writes.
- Consequence: operator code sends a refreshed expiry with each publish and
  trusts the returned room row. Stale clients cannot shorten `expires_at`, and
  already expired or ended rooms remain unwritable.
- Revisit trigger: beta rooms need explicit scheduled end times or platform
  cleanup jobs instead of activity-based expiry.

### U4. Operator Follow Room Controls

- **Goal:** Add the `Present` action menu, start/end room modal, and audience
  navigation mode control.
- **Verification:** component tests, browser smoke, and no regression to local
  `/output`.

### U5. Audience Follow Routes

- **Goal:** Add `/follow` join and live follow views with scrub/go-live behavior.
- **Verification:** component tests, mobile browser screenshots, and room-code
  denied/expired/live-only states.

### U6. Multi-Client Closeout

- **Goal:** Add repeatable mock-run/smoke for two browser contexts and realtime
  room updates.
- **Verification:** `pnpm verify`, Phase 7 mock-run, follow-room mock-run, and
  multi-client browser smoke.

Current closeout slice:

- `pnpm mock-run:phase7.5` runs follow-room domain, cloud, Supabase adapter,
  presenter-service, and route tests.
- The data package exposes in-memory operator/follower QA clients for
  repository-plus-realtime publish/subscribe smoke tests without Supabase
  credentials.
- The mock run launches the smoke follow route in Chromium and captures
  browse-allowed plus live-only follower screenshots.
- Linked Supabase migration smoke remains separate because it depends on the
  developer's local Supabase auth/project state.

## Validation

Required checks before Phase 7.5 is considered complete:

- `pnpm verify`
- `pnpm mock-run:phase7`
- new `pnpm mock-run:phase7.5`
- Supabase linked-dev migration smoke
- RLS checks for operator, signed-out room-code reader, expired room, and
  unauthorized workspace data
- live-only room smoke proving no upcoming item, strip item, or detach control is
  exposed
- desktop operator browser smoke
- mobile `/follow` browser smoke
- `/output` route smoke
- multi-client realtime smoke

## Open Questions For Review

1. Should follow rooms require a signed-in operator, or should guest-local rooms
   be allowed later through a server-backed anonymous room?
2. Should the default audience navigation mode be live-only or browse-allowed?
3. Should private workspace content be allowed in audience snapshots when an
   operator starts a room, or should the first version only expose public corpus
   and explicit Program entries?
4. Should room URLs include the code directly, or should `/follow` require manual
   code entry after scanning a QR link?
5. Should the first room expiry be time-based, operator-ended, or both?

## Success Criteria

- An operator can start a room without disrupting local `/output`.
- A follower can join from a phone using a code.
- The follower sees the operator's current live item update.
- In browse-allowed rooms, the follower can scrub through audience-visible
  nearby/prepared items and return to live with one action.
- In live-only rooms, the follower can see only the current live item and cannot
  detach from live.
- Room codes do not expose private workspace/admin data.
- The architecture keeps realtime/provider code behind adapters.

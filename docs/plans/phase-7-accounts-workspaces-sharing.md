# Phase 7: Accounts, Workspaces, Sharing

Status: foundation and workspace admin lifecycle merged
Owner scope: personal open-source project
Last updated: 2026-06-26

## Goal

Support real mosque collaboration while preserving guest presenting and the
personal cloud-save path proven in Phases 5.2 and 6.

Phase 7 adds workspace identity, roles, sharing structure, Programs, and guarded
platform-super-admin tooling. It should not turn the app into a dense admin
dashboard for ordinary operators.

## Autonomous Assumptions

The user asked the agent to continue autonomously through Phase 7. These
assumptions keep the work reversible and reviewable:

- Mosque/workspace collaboration ships before public publishing.
- Platform super-admin tooling is allowed, but destructive edits are not.
- Public corpus publishing starts disabled until import review, moderation, and
  audit events exist.
- Admin and workspace UI must stay behind services/adapters; React components
  must not call Supabase directly.
- Browser clients may use authenticated RLS for authorized admin reads, but
  service-role keys must never enter browser code.
- Guest mode and local/static corpus fallback remain available.

If these assumptions are wrong, correct this plan before merging implementation
atoms.

## Scope

### Must Ship

- Workspace tables for mosque access requests, approved workspaces, memberships,
  roles, and invitation tokens.
- Platform-super-admin grant table and RLS helpers.
- Audit events for workspace approval, membership changes, admin data edits,
  and moderation/publishing state changes.
- Program tables for prepared majlis/service flows:
  - programs
  - program sections
  - program section entries
- Workspace-aware repository contracts that can be used by agents and UI.
- Workspace request/approval flow:
  - signed-in user requests a mosque workspace
  - platform super admin approves or rejects
  - approved workspace admins can invite members
- Program preparation flow:
  - create a named Program
  - create/reorder sections such as Announcements, Nohas, Marsiyas, Quran, and
    Lecture Notes
  - add existing personal/corpus content to a specific Program section
- Program context in the operator UI so users can tell whether they are in
  general search, a live playlist, or a Program section.
- Platform super-admin console foundations for:
  - workspace approval queue
  - feedback queue read/triage
  - corpus/public-library inspection
  - audit event inspection

### Must Not Ship

- No public publishing enabled by default.
- No open public moderation queue for community submissions.
- No AI assistance, automatic tagging, translation, or recommendation editing.
- No service-role key in browser code.
- No direct database-console replacement that bypasses application services.
- No destructive corpus deletes from the UI.
- No Tauri-specific offline storage or service-worker app shell.

## Architecture Decisions

### Workspace First, Publishing Later

Decision: Phase 7 prioritizes approved mosque workspaces and Programs before
public publishing.

- Why: real collaboration is needed before global distribution. Mosque users
  can validate roles, sections, invites, and prepared content without exposing
  new content to everyone.
- Tradeoff: adding new duas, nohas, marsiyas, qasidas, and public corpus items
  for all users still requires import/review work.
- Consequence: workspace-owned content can exist before public content approval
  workflows are complete.
- Revisit trigger: beta users need public sharing more urgently than workspace
  preparation.

### RLS Helpers Own Authorization

Decision: database authorization should be expressed through small SQL helper
functions and tested policies, not repeated ad hoc policy predicates.

- Why: platform admins, workspace admins, editors, viewers, and personal owners
  need consistent access checks across multiple tables.
- Tradeoff: migrations become more important and must be smoke-tested whenever
  a policy changes.
- Consequence: application services should rely on RLS for final enforcement,
  while still performing friendly client-side gating.
- Revisit trigger: the project adds a dedicated server/API layer that can own
  authorization centrally.

### Admin Mutations Must Be Audited

Decision: platform-super-admin and workspace-admin mutations must write audit
events with actor, action, target, reason, and before/after data where feasible.

- Why: religious text, workspace access, and public-library data should be
  attributable and reversible where possible.
- Tradeoff: simple update forms need extra repository plumbing.
- Consequence: early admin UI can inspect data broadly, but mutation PRs must
  include audit tests before they are merge-ready.
- Revisit trigger: audit volume or schema complexity makes a separate event
  pipeline necessary.

### Programs Are Preparation, Playlist Is Live

Decision: use `Program` as the domain name for prepared majlis/service
containers, and keep playlists as the live presentation queue.

- Why: Programs need named sections and planning structure, while playlists
  represent the immediate sequence being presented.
- Tradeoff: the UI must clearly show which context a user is browsing.
- Consequence: `Add to Program` should always choose a target Program and
  section; it should not silently mutate the live playlist.
- Revisit trigger: beta users consistently use another term, such as Event or
  Majlis, in a way that should become the UI label.

## Data Model

Phase 7 should add backend-compatible tables and contracts for:

- `platform_admin_grants`
- `workspaces`
- `workspace_memberships`
- `workspace_invitations`
- `workspace_access_requests`
- `programs`
- `program_sections`
- `program_section_entries`
- `audit_events`
- `feedback_events`
- future-compatible moderation/admin tables as read-only placeholders when
  needed by the admin console

The existing personal tables remain valid. Workspace records should not replace
personal libraries; they extend ownership and visibility.

## PR Atoms

### U1. Phase 7 Plan

- **Goal:** Check in this plan and roadmap links.
- **Parent:** `main`.
- **Verification:** docs review and `pnpm verify` after formatting.

### U2. Workspace And Admin Domain Contracts

- **Goal:** Add domain types/helpers for workspace roles, membership status,
  workspace approval status, Programs, Program sections, audit events, and admin
  grants.
- **Parent:** U1.
- **Verification:** unit tests for role checks, Program section ordering, and
  audit event validation.

### U3. Phase 7 Supabase Migration

- **Goal:** Add workspace/admin/program/audit tables, RLS helpers, grants, and
  policies.
- **Parent:** U2.
- **Verification:** SQL migration applies to the linked dev project; backend
  smoke covers signed-out denial, signed-in personal access, workspace member
  access, workspace admin access, and platform-admin reads.

### U4. Workspace Repositories

- **Goal:** Add adapter/service boundaries for workspace access requests,
  memberships, invitations, Programs, and audit events.
- **Parent:** U3.
- **Verification:** repository mapping tests and smoke script coverage using the
  Supabase publishable key plus authenticated smoke users.

### U5. Account And Workspace Shell

- **Goal:** Add a signed-in workspace area for requesting/choosing a workspace
  without disrupting the operator flow.
- **Parent:** U4.
- **Verification:** component tests, route tests, desktop/narrow browser smoke,
  and signed-out gating checks.

### U6. Program Preparation UI

- **Goal:** Let workspace users create a Program, add sections, and add existing
  corpus/personal content to a section.
- **Parent:** U5.
- **Verification:** service tests, component tests, browser smoke, and no
  regression to Browse vs Playlist mode behavior.

### U7. Platform Admin Console Foundation

- **Goal:** Upgrade the maintainer console into a guarded platform-admin
  foundation for workspace approvals, feedback triage, corpus inspection, and
  audit-event viewing.
- **Parent:** U6.
- **Verification:** RLS tests/smoke for platform grant requirements, browser
  smoke for admin pages, and no service-role browser usage.

### U8. Phase 7 Closeout

- **Goal:** Add repeatable Phase 7 mock-run/smoke command, docs, and closeout
  notes.
- **Parent:** U7.
- **Verification:** `pnpm verify`, Phase 5.2 backend smoke, Phase 6 mock-run,
  Phase 7 mock-run, and browser smoke for operator/output/admin routes.

## Stack Shape

```text
main
  codex/phase-7-workspaces-admin-plan
    codex/phase-7-domain-contracts
      codex/phase-7-supabase-workspaces
        codex/phase-7-workspace-repositories
          codex/phase-7-workspace-shell
            codex/phase-7-program-prep
              codex/phase-7-admin-console-foundation
                codex/phase-7-closeout
```

Each implementation branch should open as a draft PR and remain unmerged until
the user explicitly asks for more merges.

## Validation

Required checks before Phase 7 is considered complete:

- `pnpm verify`
- `pnpm mock-run:phase5.2:backend`
- `pnpm mock-run:phase6`
- new `pnpm mock-run:phase7`
- Supabase linked-dev migration smoke with
  `WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK=1 pnpm mock-run:phase7`
- desktop and narrow browser smoke for visible UI atoms
- `/output` route smoke for every UI-affecting admin/workspace PR

## Implementation Stack

Phase 7 was implemented as a draft stacked PR series:

- U1: Phase 7 plan.
- U2: Workspace, Program, and audit domain contracts.
- U3: Supabase workspace/admin/Program/audit migration and RLS helpers.
- U4: Workspace, Program, invitation, access-request, and audit repositories.
- U5: Signed-in workspace shell and selected-workspace preference.
- U6: Program preparation route for Programs, sections, and existing content
  references.
- U7: Guarded platform-admin console foundation for workspace requests,
  feedback reports, corpus inspection, and audit events.
- U8: Repeatable `pnpm mock-run:phase7` closeout gate and documentation.

## Current State After Workspace Admin Lifecycle

Workspace foundations now support the first complete mosque/group onboarding
workflow, from request through approval and invitation acceptance.

Shipped:

- Signed-in users can request a mosque or group from the account workspace page.
- Signed-in users can select an approved workspace for shared Program prep.
- Platform admins can open the maintainer console and see workspace requests,
  feedback, corpus diagnostics, content intake, background assets, and audit
  events in tabs.
- Platform admins can approve or reject workspace requests from the maintainer
  console.
- Request approval creates the approved workspace, makes the requester the first
  `workspace_admin`, connects the request to the workspace, and records audit
  data.
- Workspace admins can see active members and pending invitations for the
  selected workspace.
- Workspace admins can create invite-by-email links for admins, editors, and
  viewers.
- Invited users can sign in and accept invitations from `/workspaces/invite`
  through the Supabase invitation RPC.
- Repository boundaries already cover workspace request listing/updating,
  workspace creation, membership saves, invitation rows, Program prep, and audit
  event reads/writes.
- `pnpm mock-run:workspace-admin` covers the request review, team invite,
  invitation notification, and invite acceptance lifecycle.

Missing:

- Workspace admins cannot yet change member roles, suspend members, or revoke
  pending invites from the app.
- Request approval/rejection does not yet send requester notification emails.
- Team-management status emails and analytics events are still follow-up work.

## Workspace Admin Lifecycle Stack

This stack focused on mosque onboarding and team management before remote follow
rooms.

### U9. Workspace Request Approval Actions

- **Goal:** Let a platform admin approve or reject a workspace request from the
  maintainer console.
- **Parent:** `main` after the Phase 7.2 plan update.
- **Scope:** approval creates an approved workspace, grants the requester an
  active `workspace_admin` membership, updates the request with the workspace
  id, records audit events, and refreshes the platform tab. Rejection updates
  the request, captures a review note, records an audit event, and keeps the
  requester informed through the existing workspace request status.
- **Verification:** request-action service tests, maintainer component tests,
  repository mapper coverage, and a browser smoke for the platform tab.

### U10. Workspace Team Management Surface

- **Goal:** Add a workspace-admin-facing team section for the selected approved
  workspace.
- **Parent:** U9.
- **Scope:** list active/suspended members and pending invitations, show roles in
  plain language, and expose invite/revoke/update controls only to workspace
  admins.
- **Verification:** domain permission tests, workspace component tests, RLS smoke
  for admin/editor/viewer access, and desktop/narrow screenshots.

### U11. Invitation Delivery And Acceptance

- **Goal:** Make invite-by-email real without exposing invite secrets in browser
  code.
- **Parent:** U10.
- **Scope:** use a server-side Pages Function and Supabase RPC or equivalent
  database helper to generate/hash invitation tokens, send Resend email, accept
  a signed-in user's token, create or activate the membership, and record audit
  events. Keep direct UI repository calls for read-only team state and
  non-secret mutations only.
- **Verification:** token hashing tests, function tests, Supabase migration/RLS
  smoke, invite acceptance route tests, and one end-to-end browser smoke with
  test users.

### U12. Workspace Admin Closeout

- **Goal:** Add repeatable workspace-admin mock-run coverage and documentation.
- **Parent:** U11.
- **Scope:** document the mosque application/join flow, provider variables for
  invitation email, and the expected admin/team-management lifecycle.
- **Verification:** `pnpm verify`, focused workspace/admin tests, mock-run
  coverage, and screenshots attached to the UI PR bodies.

The stack was merged through invitation delivery and analytics-boundary setup.
Future workspace admin work should continue as small follow-up PRs for
member-role changes, invite revocation, request status notifications, analytics
events, and closeout docs.

## U8 Closeout Gate

`pnpm mock-run:phase7` validates:

- Phase 7 domain contracts.
- Workspace, Program, admin-feedback, and corpus repository mappers.
- Workspace, Program, admin, and route render contracts.
- Workspace admin request review, invitation notification, and invite acceptance
  lifecycle coverage through `pnpm mock-run:workspace-admin`.
- Linked Supabase migration dry-run status.
- Phase 6 and Phase 5.2 backend smoke compatibility.

## Open Questions For Review

These should be corrected in review if the autonomous assumptions are wrong:

1. Should the first approved workspace type be called Mosque, Workspace,
   Organization, or Center in user-facing UI?
2. Should the first Program UI use the label Program, Event, Majlis, or Service?
3. Should platform-super-admin grants be manually seeded for beta, or should
   there be a guarded bootstrap path?
4. Which public corpus mutation should ship first after inspection: archive,
   supersede, metadata correction, or moderation-state transition?

## Success Criteria

- Individual users can keep using the app for free with personal cloud saves.
- A mosque can request access and be approved by a platform super admin.
- Approved workspace admins can invite members.
- Workspace users can prepare named Programs with sections.
- Operators can distinguish Program browsing from live playlist operation.
- Guest mode still works.
- Permissions are covered by tests and RLS smoke checks.
- Platform super admins can inspect and triage bad data without database-console
  access.
- Admin/workspace mutations are attributable through audit events.

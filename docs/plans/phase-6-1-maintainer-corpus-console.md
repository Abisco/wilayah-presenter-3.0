# Phase 6.1: Maintainer Corpus Console

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-24

## Goal

Add a narrow maintainer-facing console for inspecting backend corpus and feedback
state without pulling the full Phase 7 platform admin console forward.

This phase exists because Phase 6 makes the backend the preferred source for
approved corpus reads, but the maintainer still needs an in-app way to see what
the backend contains, why search/browse results look the way they do, and which
feedback reports have arrived.

The console should help maintain and debug the beta corpus. It should not become
a public publishing, moderation, import, or workspace-management surface.

## Product Decisions

- The full platform admin console remains a Phase 7 feature.
- Phase 6.1 may add a read-only maintainer console for corpus and feedback
  inspection.
- The console must be hidden from normal operator flow and never appear on the
  live output route.
- Mutations are deferred until audit events, review state transitions, and
  religious-text correction rules are designed.
- Adding new duas, ziyarat, noha, marsiya, qasida, and hadith content for
  everyone requires an import/review/publishing path, not direct ad hoc edits.
- Public corpus publishing starts disabled. Imported religious content must keep
  source metadata, review status, provenance, language, translator where
  relevant, and moderation state.

## Non-Goals

- No mosque workspaces, invites, roles, or workspace approval.
- No platform super-admin console.
- No public publishing or moderation workflow.
- No corpus row editing.
- No recommendation-rule editor.
- No AI-generated religious text or automatic religious recommendation rules.
- No bulk remote import UI.
- No service-role key in browser code.

## Architecture Decisions

### Read-Only Console Before Admin Mutations

Decision: Phase 6.1 should start with read-only inspection and diagnostics.

- Why: the app needs visibility into backend corpus and feedback state before
  safe repair/publishing workflows exist.
- Tradeoff: the maintainer can inspect issues but still fixes data through
  migrations, seed scripts, or reviewed import commands.
- Consequence: console repositories should expose list/search/read methods only.

### Admin Access Stays Behind Adapters

Decision: maintainer console UI must call application services, not Supabase
directly.

- Why: the admin surface will later need stronger authorization, audit events,
  and possibly server-side endpoints.
- Tradeoff: read-only data needs a small repository boundary now.
- Consequence: the first console can use the publishable key for public corpus
  reads, but private feedback reads require a future server/admin-safe endpoint
  or explicit development-only tooling.

### Corpus Review Is Separate From Public Publishing

Decision: adding public marsiya/noha/qasida/dua/ziyarat content should flow
through import review before becoming `approved_public`.

- Why: religious content needs source trust, provenance, language/translator
  metadata, and review before everyone can use it.
- Tradeoff: a maintainer cannot simply paste text into a public table from the
  first console.
- Consequence: Phase 6.1 may prepare import-review diagnostics, but public
  publishing waits for audit-backed admin work.

## Data Scope

### Corpus Inspection

The console may inspect:

- corpus row counts by work kind and source kind
- moderation-state counts
- recent/updated corpus rows
- search by text, title, work, reference, source kind, and work kind
- corpus payload preview
- source metadata and provenance fields
- row origin and cache diagnostics where available

### Feedback Inspection

The console may prepare for feedback inspection, but private feedback reads
should not be exposed to browser clients with the publishable key.

Allowed early paths:

- show local fallback feedback reports stored in browser storage
- document the backend feedback queue and smoke reports
- add a server/admin-safe repository contract for later private reads

Do not weaken `feedback_reports` RLS to make browser reads easy.

### Import Review Preparation

The console may link to future import review outputs and define expected review
metadata for:

- duas and ziyarat
- noha, marsiya, matam, and qasida sets
- hadith sources
- curated public library items

## PR Atoms

### U1. Phase 6.1 Plan

- **Goal:** Check in this plan and route the roadmap between Phase 6 closeout
  and Phase 7.
- **Dependencies:** Phase 6 feedback backend branch.
- **Verification:** docs review.

### U2. Maintainer Console Route Shell

- **Goal:** Add a hidden route and basic layout for maintainer diagnostics.
- **Dependencies:** U1.
- **Verification:** route parsing tests and browser smoke; route never renders
  on `/output`.

### U3. Corpus Summary Repository

- **Goal:** Add a read-only corpus summary/search service behind an adapter.
- **Dependencies:** U2 and Phase 6 corpus backend adapter.
- **Verification:** tests for row count mapping, moderation/source/work filters,
  empty backend fallback, and no Supabase imports in React components.

### U4. Corpus Inspector UI

- **Goal:** Display corpus counts, filters, search results, and payload/source
  preview from the maintainer service.
- **Dependencies:** U3.
- **Verification:** component tests plus browser smoke against seeded dev data.

### U5. Feedback Queue Visibility Plan

- **Goal:** Define how private feedback reports become visible without weakening
  browser RLS.
- **Dependencies:** Phase 6 feedback backend migration.
- **Verification:** docs/tests for local fallback report viewing and private
  backend-read non-goal.

### U6. Import Review Follow-Up Plan

- **Goal:** Plan the next import/review tooling needed before adding global
  duas, ziyarat, noha, marsiya, qasida, or hadith content.
- **Dependencies:** U3/U4 discoveries.
- **Verification:** plan lists source metadata, validation reports, and review
  gates.

## Success Criteria

- Maintainer can inspect backend corpus coverage without using the database
  console.
- Normal users do not see maintainer tooling in the operator flow.
- Live output route remains clean.
- UI components do not import Supabase directly.
- Console is read-only and does not weaken feedback or corpus RLS.
- Plan clearly distinguishes Phase 6.1 maintainer diagnostics from Phase 7
  platform admin, moderation, and publishing.

## Deferred

- Public content publishing.
- Corpus edit/repair forms.
- Moderation queues and reviewer assignment.
- Audit-backed admin mutations.
- Workspace/org admin.
- Bulk remote source imports.
- AI cleanup, tagging, translation, or recommendation assistance.

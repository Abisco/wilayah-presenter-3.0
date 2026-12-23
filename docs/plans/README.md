# Phase Plans

Every phase must have a checked-in plan before implementation starts.

## Current Plans

- `phase-0-foundation.md`: implemented in PR 1.
- `phase-1-current-parity.md`: complete and merged in PR 12.
- `phase-1-implementation-report.md`: historical report for the first Phase 1
  stack, retained to explain the queue-first attempt and later correction.
- `phase-2-corpus-api-foundation.md`: completed Phase 2 plan for API-shaped
  corpus internals before hadith/dua/deck expansion.
- `phase-2-implementation-report.md`: completion summary for the static
  no-database Phase 2 corpus foundation stack.
- `phase-2-5-feedback-intake.md`: local feedback intake shipped first; Phase 6
  adds write-only Supabase feedback submission with local fallback.
- `phase-3-custom-text-hadith-dua.md`: local-first custom text, templates,
  hadith, dua, ziyarat, search polish, and closeout validation have shipped.
- `phase-3-implementation-report.md`: implementation summary and validation
  evidence for the local Phase 3 stack.
- `phase-4-presentation-templates.md`: planned presentation-template, theme,
  custom color, and default-template foundation.
- `phase-4-5-operator-chrome.md`: in-progress operator header, tooltip, and
  help-popover polish before mobile work.
- `phase-4-6-mobile-operator-controller.md`: planned mobile/foldable operator
  pass before deck-builder work adds more controls.
- `phase-4-7-operator-ux-audit.md`: planned full operator UI/UX audit after
  mobile control is stabilized.
- `phase-4-8-operator-help-menu-refresh.md`: in-progress help popover copy and
  information-architecture refresh after the operator surface grew.
- `phase-4-8-layer-placement-safe-areas.md`: planned per-layer text placement
  and camera-safe areas without multiplying output looks.
- `phase-4-9-language-layer-spacing.md`: planned Arabic/source to
  English/readable spacing control stacked on Phase 4.8 placement.
- `phase-5-deck-builder.md`: planned deck/content-set builder for
  noha/marshiya/matam/qasida content.
- `phase-5-1-operator-tools-rework.md`: planned operator information
  architecture rework that replaces the broad Create tab with persistent
  search/context and tool sections for Playlist, Display, Recitations, and
  Announcements. The Tools panel it describes was retired by `console-redesign.md`.
- `phase-5-2-backend-sync-spike.md`: planned thin Supabase backend slice for
  email magic link auth, read-only corpus mirror, and personal saved
  announcements/recitation sets before full workspace sharing.
- `phase-5-3-manual-timer-announcements.md`: planned manual countdown timers
  inside Announcements, with custom label/duration/supporting text and no
  prayer-time or namaaz API integration.
- `phase-5-4-salaat-countdown.md`: planned provider-backed salaat countdown
  helper that fetches daily timings, fills an operator-reviewed timer draft, and
  keeps provider data out of live output.
- `phase-6-backend-persistence-sync-foundation.md`: planned backend persistence,
  online corpus, local cache/offline fallback, feedback backend intake, and
  sync-status foundation after the Phase 5.2 Supabase validation slice.
- `phase-6-1-maintainer-corpus-console.md`: planned read-only maintainer corpus
  and feedback diagnostics before the full Phase 7 platform admin console.
- `issue-182-unsaved-set-output.md`: in progress; stops recitation sets that the
  output window cannot load from being presented as live.
- `phase-7-accounts-workspaces-sharing.md`: foundation and first
  workspace-admin lifecycle merged for accounts, mosque/group workspaces,
  Programs, request approval, invitations, platform-admin foundations, and audit
  events.
- `phase-7-1-beta-content-asset-intake.md`: implemented end to end, including
  content intake, background asset review/upload, the operator background
  picker, and the automatic background recommendation defaults that earlier
  remained follow-up work.
- `phase-7-2-workspace-account-clarity.md`: implemented account and mosque/group
  copy pass that explains shared access and admin-page routing without exposing
  grant internals to ordinary users.
- `phase-7-2-readable-operator-preview.md`: superseded by
  `phase-7-2-preview-display-control-stability.md`; the operator preview now
  keeps exact output framing and uses a bounded slide-text summary for
  readability.
- `phase-7-2-text-fit-intent.md`: implemented intent-based text amount,
  source/readable balance, and language-aware auto-fit controls.
- `phase-7-2-preview-display-control-stability.md`: implemented display
  control stability, exclusive output language selection, long-verse coverage,
  and preview-remount smoke validation.
- `phase-7-4-analytics-foundation.md`: implemented the analytics boundary,
  env-gated lazy PostHog adapter, and first privacy-reviewed product events;
  closeout docs/status cleanup and configured-env smoke remain.
- `phase-7-5-remote-follow-rooms.md`: implemented follow-room contracts,
  Supabase schema/repositories, operator controls, audience routes, mock run,
  and the closeout smoke (linked Supabase check now explicit behind
  `WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK=1`); audience-view UX hardening remains.
- `phase-7-6-text-annotations-rich-editing.md`: partially implemented —
  annotation contracts (U2), `/output` rendering (U3), and session-local editing
  controls (U4) are merged. Next is U5 local-first persistence (tier 2) so
  styling survives reload via the localStorage layer, then U6 closeout;
  backend/workspace persistence (tier 3) is deferred.
- `comment-policy-check.md`: comment policy and the `pnpm comments:check`
  comment-ratio check wired into `pnpm verify`.
- `roadmap-amendments-2026-06-22.md`: planning amendments for Programs,
  display line spacing, recitation-builder prior art, custom dropdowns, and
  mobile mock-run expectations.
- `phase-8-tauri-shell-spike.md`: initial Tauri shell scaffold exists for
  parallel desktop feasibility work; full desktop/offline remains later.
- `presenter-app-decomposition.md`: planned slice-by-slice split of what is left
  of `presenter-app.tsx` after the console redesign, into focused modules with no
  behaviour change, the flows each slice must keep green, and the ratchet cap
  step per slice (#203, re-planned in #237).
- `console-redesign.md`: operator console redesign (prototype variant C from #191
  and #200), built: a live pointer separate from the selection, then the console
  rebuilt in place, slice by slice (#226). Records what shipped and why.
- `console-reset.md`: brings the shipped console back to the approved prototype's simplicity,
  with budgets, an operator-walkthrough gate and realistic prototype phases.

## Required Flow

1. Draft the phase plan in this folder.
2. Review it against `docs/master-plan.md`.
3. List what the user must provide before work starts.
4. Break the phase into reviewable PR atoms.
5. Include testing, browser validation, and documentation updates in the plan.
6. Define the stack shape when atoms depend on each other.
7. Before committing the plan, ask the user the alignment questions that would
   expose wrong assumptions, hard-to-reverse decisions, or hidden scope creep.
8. Commit the plan before implementation begins only after that checkpoint is
   resolved.

## PR Size Rule

Aim for PRs that are reviewable in one sitting. A useful default budget is
roughly 10 files or 500 changed lines. Larger PRs need an explicit reason in
the phase plan and should be split into a stack when possible.

## Stack Rule

Use `docs/stacked-pr-workflow.md` when a phase becomes multiple dependent PRs.
Each atom should name its parent branch or state that it branches from `main`.
Child PRs must target their direct parent branch.

## Screenshot Rule

UI-affecting PRs must capture screenshots before review. Include desktop,
narrow, and changed live-output layouts. If screenshots expose clipping,
overlap, horizontal overflow, or visual clutter, fix those issues before asking
the user to review.

Design-changing PRs must also include rendered screenshots or durable screenshot
links directly in the PR body. Local screenshot paths are not enough for review.
Do not check routine review screenshots into the repository; use PR body
attachments or screenshots shown in the session.

Conversation decisions are useful, but committed plans are the source of truth.

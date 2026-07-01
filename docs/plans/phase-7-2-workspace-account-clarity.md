# Phase 7.2: Workspace Account Clarity

Status: implemented — account popover copy now distinguishes personal saves from
mosque/group workspaces, and the admin badge reads "Admin page access" so it
does not imply workspace ownership
Owner scope: personal open-source project
Last updated: 2026-06-30

## Goal

Make the signed-in account and shared mosque/group surfaces explain what the
user can do next, without exposing implementation terms as primary UI.

## Context

Phase 7 added account auth, workspace requests, workspace selection, Programs,
and a guarded maintainer console. The first shared workspace shell currently
surfaces raw access facts such as membership counts and platform-admin status
before it explains the user journey.

## Scope

- Replace debug-like workspace summary cards with user-facing status cards.
- Explain that a mosque or group is a shared community space for saved Programs.
- Show the admin page path only when the signed-in account has the platform
  grant.
- Make the account popover clarify the difference between guest mode, personal
  cloud saves, mosque/group settings, and admin access.
- Keep the existing routes, permissions, data adapters, and request flow.

## Out Of Scope

- No permission model changes.
- No workspace approval, invitation, or membership mutation UI.
- No new provider calls from UI components.
- No public publishing or content moderation changes.

## Decision

Use plain user-facing nouns in the primary account and shared-access UI:
`Mosque & group`, `shared Programs`, and `Admin page`.

## Rationale

- Why: operators need to know whether they can save personally, prepare with a
  community, or review shared-access requests. A boolean labeled `Platform
admin` answers none of those questions for ordinary users.
- Tradeoff: maintainer-facing copy becomes slightly less literal than the
  database grant name.
- Consequence: code can keep `platformAdmin` as the domain field, but visible UI
  should reserve `platform admin` for guarded maintainer-console internals.
- Revisit trigger: revisit the copy when workspace admins can invite members or
  when maintainer tools gain mutation-heavy approval flows.

## User Setup

None. This is a UI copy and navigation pass over the existing Phase 7 routes.

## PR Atom

Single reviewable atom on top of the current worktree:

- Mosque/group settings and account popover clarity copy.
- Component tests for the user-facing language.
- Desktop and narrow screenshots for the changed Workspaces/account surfaces.

## Validation

- `pnpm test -- apps/web/src/areas/workspaces/components/workspace-shell-page.test.tsx`
- `pnpm verify`
- Browser screenshot validation for desktop and narrow Workspaces views.

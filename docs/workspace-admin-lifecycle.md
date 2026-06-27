# Workspace Admin Lifecycle

This document describes the current mosque and group onboarding flow for beta
testing. It is intentionally about application behavior, not raw Supabase table
maintenance.

## Roles

- **Signed-in user:** can request shared mosque or group access.
- **Platform admin:** can review requests from the admin page.
- **Workspace admin:** can manage the selected approved mosque or group team.
- **Workspace editor/viewer:** can use shared workspace context according to
  the role permissions enforced by the workspace domain and RLS policies.

The UI uses "mosque or group" for ordinary users. `workspace` remains the code
and database term because the same model can support a mosque, recitation team,
or organizing group.

## Application Flow

1. A signed-in user opens **Mosque & Group Settings** from the account surface.
2. The user submits the mosque or group name, contact email, and optional review
   message.
3. A platform admin opens `/maintainer`, reviews the request in the platform tab,
   and approves or rejects it.
4. Approval creates the approved workspace, connects it to the request, grants
   the requester an active `workspace_admin` membership, and records audit data.
5. Rejection updates the request with the review result and records audit data.
6. The requester refreshes **Mosque & Group Settings** and can select the
   approved mosque or group.
7. A workspace admin creates email invitations for editors, viewers, or other
   admins.
8. The invited user signs in with the invited email address, opens the invite
   link, and accepts it from `/workspaces/invite`.
9. Invite acceptance activates the membership through the Supabase invitation
   RPC and records the membership under the shared workspace.

## Email Delivery

Workspace invitation email uses a same-origin Cloudflare Pages Function backed
by Resend. The browser creates the pending invitation row and sends only the
notification request to the configured function endpoint.

Required Cloudflare Pages variables:

```text
RESEND_API_KEY=<server-only Resend API key>
WORKSPACE_INVITATION_FROM=Wilayah Presenter <noreply@mail.wilayahpresenter.com>
VITE_WORKSPACE_INVITATION_NOTIFICATION_ENDPOINT=/api/workspace-invitations/notification
```

`RESEND_API_KEY` must stay server-only. Do not add a `VITE_` prefix to it.

Invitation email is best-effort. The pending invitation is written before the
notification request. If email delivery fails, the app reports the failure
without weakening the live output route or exposing the raw token in analytics.

## Current Verification

Use the focused lifecycle gate while working on mosque/group admin flows:

```bash
pnpm mock-run:workspace-admin
```

The broader Phase 7 gate also runs it:

```bash
pnpm mock-run:phase7
```

The focused gate covers request review helpers, workspace repository mappers,
team invite helpers, invitation notification provider behavior, shared function
email rendering, maintainer UI rendering, workspace settings rendering, and
invite acceptance rendering.

## Deliberate Gaps

- Workspace admins can create invitations, but role changes, member suspension,
  and invitation revocation still need dedicated mutation helpers, RLS coverage,
  and UI controls.
- Workspace request approval and invitation acceptance are audited, but ordinary
  users do not yet receive status emails for request approval or rejection.
- PostHog analytics is still behind the provider-neutral analytics boundary.
  Product events should not include workspace names, emails, invite tokens,
  feedback bodies, or religious text.

# Phase 7.2 Feedback Email Notifications

## Status

Planned for a small implementation branch.

## Goal

Use the newly verified Resend sending domain for private maintainer
notifications without exposing provider secrets to the browser.

## Scope

- Send best-effort email notifications for feedback and bug reports.
- Keep feedback persistence unchanged: Supabase remains the primary private
  queue, with browser-local fallback when cloud delivery fails.
- Add a same-origin Cloudflare Pages Function endpoint for Resend delivery.
- Document the Cloudflare Pages and Resend environment variables.

## Out Of Scope

- Workspace request, approval, invitation, and review emails. Those should use
  the same notification boundary after the workspace approval flow exists.
- Email queue retries, delivery analytics, inbound email, and unsubscribe flows.
- Sending Resend API keys to browser code.

## Key Decisions

- **Use a Cloudflare Pages Function for the first email sender.** Netlify still
  owns DNS, but the current app runs on Cloudflare Pages. A same-origin Pages
  Function lets the browser call a narrow app endpoint while keeping
  `RESEND_API_KEY` server-side. The tradeoff is that this is host-specific; if
  hosting moves, only the notification adapter should change.
- **Make email best-effort.** Feedback saving must remain reliable during live
  presenting. Email failures should not block the report receipt.
- **Keep notification composition separate from feedback persistence.** The
  existing feedback provider decides where a report is stored; the notification
  provider observes the saved report and receipt.

## Implementation Units

### U1. Feedback Notification Boundary

- **Goal:** Add a feedback notification provider contract and browser HTTP
  adapter.
- **Files:** `apps/web/src/areas/feedback/services/feedback-service.ts`,
  `apps/web/src/areas/feedback/services/feedback-notification-provider.ts`,
  `apps/web/src/areas/feedback/services/index.ts`,
  `apps/web/src/areas/feedback/services/*.test.ts`.
- **Verification:** Unit tests cover successful notification, failure swallowing,
  missing endpoint setup, and HTTP request payloads.

### U2. Resend Serverless Endpoint

- **Goal:** Add a Cloudflare Pages Function that accepts sanitized feedback
  report payloads and sends an email through Resend.
- **Files:** `functions/api/feedback-notification.ts`,
  `functions/_shared/feedback-notification.ts`,
  `functions/_shared/feedback-notification.test.ts`, `vitest.config.ts`.
- **Verification:** Function tests cover disabled env, invalid request payloads,
  and Resend request construction.

### U3. App Wiring And Setup Docs

- **Goal:** Wire the presenter feedback service to the notification provider
  when configured and document required env vars.
- **Files:** `apps/web/src/areas/presenter/presenter-app.tsx`,
  `apps/web/.env.example`, `apps/web/src/vite-env.d.ts`,
  `docs/provider-setup.md`.
- **Verification:** Typecheck and focused feedback tests pass.

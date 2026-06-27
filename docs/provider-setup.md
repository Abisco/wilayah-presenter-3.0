# Provider Setup

This doc tracks providers we expect to use and what the user must create.

## Provider Ownership Map

| Provider   | Status                         | Owns                                                                                                                 | Does Not Own                                                                  |
| ---------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Netlify    | Current for DNS and legacy app | DNS records for `wilayahpresenter.com`; old Wilayah Presenter 2.0 app until v3 fully replaces it                     | Wilayah Presenter 3.0 runtime secrets or serverless functions                 |
| Supabase   | Current                        | Postgres database, Auth, RLS, auth email SMTP configuration                                                          | DNS, web hosting, Resend API keys, Cloudflare R2 objects                      |
| Cloudflare | Current                        | Wilayah Presenter 3.0 Pages hosting, Pages Functions, R2 background asset storage, app runtime environment variables | DNS records while Netlify remains authoritative; Supabase database/Auth state |
| Resend     | Current                        | Email sending domain, Supabase Auth SMTP delivery, app notification email delivery                                   | Database, DNS hosting, app runtime                                            |
| PostHog    | Current                        | Privacy-conscious product analytics, future feature flags behind an app adapter                                      | Error reporting, auth, database storage, automatic session capture            |
| Sentry     | Planned                        | Error reporting and release health                                                                                   | Product analytics, auth, database storage                                     |

Netlify is still authoritative for DNS. Cloudflare runs the current app.
Supabase owns identity and database state. Resend sends email, but its API key
belongs only in server-side runtime variables.

## Phase 0

No paid provider setup required unless the user wants beta deployment
immediately.

Needed soon:

- GitHub repository under personal account
- Cloudflare Pages project for `beta.wilayahpresenter.com`

## Supabase

Use for:

- auth
- database
- database row storage
- row-level security

Setup needed before Phase 5.2:

- create personal Supabase project
- choose region
- confirm pricing tier
- enable Data API
- disable automatic exposure of new tables
- enable automatic RLS for new tables
- configure email magic link auth
- configure Supabase Auth URL settings for the app origins
- add Cloudflare Pages Preview and Production environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- create separate beta/production projects later if needed

Pricing reference: https://supabase.com/pricing

Do not share or commit the database password, direct database URI, secret key,
service role key, or JWT secret. Browser code should use only the Supabase
project URL and publishable key.

## Cloudflare Pages

Use for:

- Wilayah Presenter 3.0 hosting
- Pages Functions for same-origin API routes
- preview and production deployments
- app runtime environment variables and server-only secrets

Configured beta project:

```text
wilayah-presenter-3-0
```

Cloudflare Pages owns runtime variables for the current app. Keep DNS records in
Netlify while Netlify remains the authoritative DNS provider.

## Cloudflare R2

Use for:

- processed platform-admin background image variants
- same-origin public asset serving through Pages Functions

Configured for the beta Pages project:

- Pages project: `wilayah-presenter-3-0`
- R2 bucket: `wilayah-presenter-background-assets-beta`
- Pages Function binding: `BACKGROUND_ASSETS`
- Public route shape: `/background-assets/{assetSlug}/{variant}.webp`
- Upload endpoint: `/api/background-assets/upload`

The browser does not receive Cloudflare write credentials. The maintainer editor
renders processed desktop/mobile blobs locally, then posts them to the
same-origin Pages Function with the signed-in Supabase access token. The
Function verifies the Supabase user and `platform_admin_grants` row before
writing to R2.

Local R2 smoke testing needs a signed-in platform-admin access token:

```bash
WILAYAH_BACKGROUND_EDITOR_SMOKE_ACCESS_TOKEN=<supabase-access-token> \
  pnpm browser-smoke:background-editor
```

Without that token, the same command runs the export-only editor smoke and does
not call the Pages Function.

### Supabase Auth Redirect URLs

The web app sends magic links with `emailRedirectTo` set to the current origin
plus `/auth/callback`. Supabase only honors that value when it matches the
project's Auth URL Configuration allow-list; otherwise it falls back to the
configured Site URL.

For the resettable development project, set the Site URL to the canonical dev
deployment:

```text
https://wilayah-presenter-3-0.pages.dev
```

Add redirect URLs for every origin used to sign in:

```text
https://wilayah-presenter-3-0.pages.dev/auth/callback
https://**.wilayah-presenter-3-0.pages.dev/auth/callback
https://wilayahpresenter.com/auth/callback
https://beta.wilayahpresenter.com/auth/callback
https://**.wilayahpresenter.com/auth/callback
http://127.0.0.1:5173/auth/callback
http://localhost:5173/auth/callback
```

Use exact callback URLs for production domains. Wildcards are useful for
Cloudflare Pages previews, beta subdomains, and future subdomains, but they
should not replace the explicit production callback URL. The wildcard
`https://**.wilayahpresenter.com/auth/callback` covers subdomains such as
`beta.wilayahpresenter.com`; it does not cover the apex domain, so keep
`https://wilayahpresenter.com/auth/callback` listed separately.

If sign-in opens `http://localhost:3000/#access_token=...`, the Supabase Site URL
or redirect allow-list is stale for this repo. The local Vite dev server runs on
`127.0.0.1:5173` by default, so `localhost:3000` should only be kept if a server
is intentionally running there.

If the project uses a customized Supabase email template, make sure the template
uses Supabase's redirect target rather than hard-coding the Site URL. See the
official Supabase Redirect URLs guide:
https://supabase.com/docs/guides/auth/redirect-urls

## Resend

Use for:

- Supabase Auth magic-link SMTP delivery
- private maintainer notifications for feedback and bug reports
- workspace invitation notifications
- future workspace request, approval, and review notifications

Configured sending domain:

```text
mail.wilayahpresenter.com
```

Supabase Auth SMTP should use the Resend SMTP credentials from the Supabase
dashboard. Do not commit the SMTP password or Resend API key.

For feedback and workspace invitation emails, configure these Cloudflare Pages
environment variables:

```text
RESEND_API_KEY=<server-only Resend API key>
FEEDBACK_NOTIFICATION_TO=<maintainer email, comma-separated if needed>
FEEDBACK_NOTIFICATION_FROM=Wilayah Presenter <noreply@mail.wilayahpresenter.com>
WORKSPACE_INVITATION_FROM=Wilayah Presenter <noreply@mail.wilayahpresenter.com>
```

Configure this browser-visible environment variable for the web app:

```text
VITE_FEEDBACK_NOTIFICATION_ENDPOINT=/api/feedback-notification
VITE_WORKSPACE_INVITATION_NOTIFICATION_ENDPOINT=/api/workspace-invitations/notification
```

`RESEND_API_KEY` must never use the `VITE_` prefix. Vite exposes `VITE_*` values
to browser code, so only the same-origin function URL belongs there.

The feedback and workspace invitation email paths are best-effort. Feedback is
first written to the private Supabase feedback queue or browser-local fallback;
workspace invitations are first written as pending Supabase rows. Notification
failure must not block the operator or live output.

See `docs/workspace-admin-lifecycle.md` for the current mosque/group request,
approval, invitation, and acceptance flow.

## Nojumi Prayer Times

Use for:

- beta salaat countdown lookup from latitude/longitude
- operator-reviewed timer draft prefill

The browser must call the same-origin `/api/prayer-times` function instead of
calling Nojumi directly. The function owns the Nojumi request, maps provider
fields into app-owned timing entries, and returns only the timings needed by the
operator UI.

Configure this server-only Cloudflare Pages environment variable:

```text
NOJUMI_PRAYER_TIMES_KEY=<Nojumi API key>
```

Do not use a `VITE_` prefix for the Nojumi key. Vite exposes `VITE_*` values to
browser code.

The first implementation should show only fields returned by Nojumi. Do not
infer missing Asr, Isha, or iqama times from other timing fields.

## PostHog

Use for:

- product analytics
- future feature flags behind an app-level flag adapter

Current setup:

- analytics is enabled only when `VITE_POSTHOG_KEY` is configured
- browser code calls the app analytics adapter, not the PostHog SDK directly
- the PostHog browser SDK is lazy-loaded by the analytics adapter
- events are reviewed, hand-authored product events only
- autocapture, automatic pageview/pageleave capture, session recording, surveys,
  performance capture, exception capture, and feature-flag fetching are disabled
  in the initial browser adapter

Configure these Cloudflare Pages environment variables for preview/production
when analytics should be active:

```text
VITE_POSTHOG_KEY=<public PostHog project key>
VITE_POSTHOG_HOST=https://us.i.posthog.com
```

`VITE_POSTHOG_KEY` is a browser-visible project key, not a server secret. Do not
put a personal API key or write-scoped provider token in a `VITE_` variable.

Leave `VITE_POSTHOG_KEY` unset locally or in environments where analytics should
no-op. Session replay should stay disabled until the privacy policy and consent
model are explicit.

Pricing reference: https://posthog.com/pricing

## Sentry

Use for:

- production error reporting
- release health
- source-map backed stack traces when build setup is ready

Planned setup:

- create a personal/open-source Sentry project
- decide environment names for local, preview, beta, and production
- add browser DSN through Cloudflare Pages environment variables
- keep event payloads free of religious text content and private workspace data

Pricing reference: https://sentry.io/pricing/

## Feedback Intake

Needed after Phase 2 and before or alongside Phase 3:

- a private destination for beta bugs and product feedback
- a simple schema with separate `bug` and `feedback` types
- a path for the project owner and future LLM agents to read and summarize the
  queue

Provider candidates:

- Notion database as the likely first option because it is private,
  human-readable, and easy for agents to inspect later.
- Supabase `feedback_reports` table once auth/workspaces are active.
- GitHub Issues only for intentionally public technical issues.
- Email/webhook fallback if the first implementation needs to stay extremely
  small.

Do not send user feedback directly from the browser with provider secrets.
Submission should go through a server-side endpoint or provider-safe form
adapter. Reports should avoid screenshots/context payloads by default unless the
user explicitly attaches them.

## Thaqalayn

Use for Shia hadith search/import after adapter review.

References:

- API home: https://www.thaqalayn-api.net/
- GitHub: https://github.com/MohammedArab1/ThaqalaynAPI
- Thaqalayn foundation/library: https://thaqalayn.net/

Questions:

- API availability and rate limits
- usage and source-metadata expectations
- whether to cache normalized results locally

## Quran Data

Required:

- Arabic Quran text
- Ali Quli Qara'i English translation
- translation metadata that allows future translators/languages

Potential sources to evaluate:

- Quran Foundation/Quran.com developer APIs:
  https://quran.com/en/developers
- Quran Foundation API docs for words/translations:
  https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/verses-by-chapter-number/
- Tanzil translation downloads:
  https://tanzil.net/trans/
- QUL/Tarteel resources:
  https://qul.tarteel.ai/resources/translation

Do not import a Quran translation until usage expectations are clear. For Phase
1, Ali Quli Qara'i is approved by the project owner for non-commercial
mosque/open-source usage. Keep translator/source metadata in the data model for
operator clarity and future translation comparison, not as a formal attribution
gate.

## AI Providers

Possible providers:

- OpenAI
- other future model providers through the same adapter

Do not build AI provider calls into UI components. Use `AiProviderAdapter` and
server-side mediation.

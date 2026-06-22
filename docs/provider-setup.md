# Provider Setup

This doc tracks providers we expect to use and what the user must create.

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
- storage
- row-level security
- edge functions

Setup needed before Phase 5.2:

- create personal Supabase project
- choose region
- confirm pricing tier
- enable Data API
- disable automatic exposure of new tables
- enable automatic RLS for new tables
- configure email magic link auth
- add Cloudflare Pages Preview and Production environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- create separate beta/production projects later if needed

Pricing reference: https://supabase.com/pricing

Do not share or commit the database password, direct database URI, secret key,
service role key, or JWT secret. Browser code should use only the Supabase
project URL and publishable key.

## PostHog

Use for:

- product analytics
- error visibility later if desired
- feature flags later if needed
- session replay only if privacy policy and consent are clear

Phase 0 decision:

- analytics should be privacy-conscious
- no default autocapture until we decide consent and retention

Pricing reference: https://posthog.com/pricing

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

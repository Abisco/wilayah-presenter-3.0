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

Setup needed before Phase 4 or earlier if cloud sync is pulled forward:

- create personal Supabase project
- choose region
- confirm pricing tier
- configure auth providers
- create separate beta/production projects if needed

Pricing reference: https://supabase.com/pricing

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

# Hosting And Environments

## Domain Strategy

- Keep current `wilayahpresenter.com` on the existing Netlify app until v3
  reaches Phase 1 parity.
- Host v3 beta at `beta.wilayahpresenter.com`.
- Switch production only after a real mosque can use v3 for a normal program.

## Recommended Hosting

Use Cloudflare Pages for the beta web app.

Reasons:

- GitHub deploys are straightforward.
- Static app hosting should be cheap or free at early usage.
- Cloudflare can later support Workers, R2, and custom routing if needed.
- The beta domain can coexist with the current Netlify production site.

Cloudflare developer platform pricing should be checked before setup:
https://www.cloudflare.com/plans/developer-platform/

## Provider Accounts

Keep early provider accounts under the user's personal account:

- GitHub repository
- Cloudflare Pages project
- Supabase project
- PostHog project
- AI provider keys, when introduced

Do not set this up under a Wonderly org.

## Environments

Recommended:

- local
- beta
- production

Optional later:

- preview deployments per PR
- staging with production-like Supabase project

## Secrets

Never commit secrets. Expected environment variables later:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `VITE_POSTHOG_KEY`
- `VITE_POSTHOG_HOST`
- `OPENAI_API_KEY` or future provider key
- `THAQALAYN_API_BASE_URL`

Client-side keys must be safe for browser exposure. Privileged provider calls go
through backend/edge functions.

For Supabase's newer API key model, browser code should use the publishable key.
Older docs may refer to this as an anon key; this project uses
`VITE_SUPABASE_PUBLISHABLE_KEY` to avoid baking legacy naming into new code.

## Cutover Criteria

Do not point `wilayahpresenter.com` at v3 until:

- Phase 1 parity checklist passes
- at least one real program has run on beta
- lower-third output is visually approved
- rollback path is documented
- analytics/error monitoring are operating
- offline/prepared-content behavior is validated

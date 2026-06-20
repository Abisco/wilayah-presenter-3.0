# Feature Flags

Feature flags are useful but can become bloat. The default is simple constants
and provider-side entitlements, not a full feature-flag platform.

## Current Policy

- Do not add feature flags for ordinary development branches.
- Use route guards, constants, or environment checks for clearly future-gated
  areas.
- Add a real feature flag only when a feature needs selective release without a
  deploy.

## Early Flags

Defined in `@wilayah/config`:

- `aiAssistant`
- `publicPublishing`
- `audioFollowAlong`
- `desktopTauriShell`
- `sourceImportJobs`

All default to off.

## PostHog

PostHog can be used for feature flags later, but do not wire UI behavior
directly to PostHog SDK calls. Use an app-level flag service so the provider
can change.

PostHog pricing currently includes a free feature-flag request tier:
https://posthog.com/pricing

# Wilayah Presenter Agent Guide

This is a personal open-source project. Do not use Wonderly-specific skills,
organizations, providers, billing assumptions, or naming.

## Working Rules

- Keep changes small enough for readable PRs.
- Follow `docs/agent-coding-practices.md` for PR sizing, screenshot validation,
  and UI evidence.
- Every implementation phase starts with a checked-in phase plan under
  `docs/plans/`.
- Prefer explicit adapters for data, AI, analytics, storage, and external APIs.
- Do not call Supabase, OpenAI, PostHog, Thaqalayn, Quran providers, or any
  future service directly from UI components.
- Preserve current Wilayah Presenter parity before expanding scope.
- Treat the live output as sacred: no loading screens, no silent clipping, and
  no AI-generated text going directly live.
- Ask when direction is materially ambiguous, especially around religious text,
  publishing, moderation, or cost-bearing AI usage.

## Quality Bar

- Run `pnpm verify` before a PR is considered ready.
- Capture screenshots for every UI-affecting PR and fix visible layout issues
  before review.
- Add tests for domain rules, adapters, render contracts, and permissions.
- Document any provider setup the user must do before the phase starts.
- Use conventional commit messages in the format `type(area): message`.

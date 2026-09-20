# Wilayah Presenter Agent Guide

This is a personal open-source project. Do not use Wonderly-specific skills,
organizations, providers, billing assumptions, or naming.

## Tooling Boundaries

- Never use Biblio, `mcp__biblio`, `expert_code_review`, Wonderly skills, or
  Wonderly/Compound Engineering validation tooling in this repo.
- Do not add Biblio, Compound Engineering, or Wonderly validation badges or
  references to Wilayah Presenter PRs.
- Ground Wilayah work in this repository's docs, local code, GitHub state, and
  project-approved providers only.

## Working Rules

- Keep changes small enough for readable PRs.
- Follow `docs/agent-coding-practices.md` for PR sizing, screenshot validation,
  and UI evidence.
- Follow `docs/naming-conventions.md` for file, symbol, schema, and event names.
- Follow `docs/design-system.md` for Tailwind-first styling and reusable
  component patterns.
- Follow `docs/stacked-pr-workflow.md` for stacked PRs. Use `gt` for stack
  tracking, restacking, and PR submission when available.
- Every implementation effort starts as a decision ticket on the wayfinder map
  (a GitHub issue; see `docs/agents/issue-tracker.md`), resolved into a spec
  before implementation begins.
- Consult `docs/product-thesis.md` for product philosophy and boundaries, and
  `CONTEXT.md` for domain vocabulary, before proposing product or naming
  decisions.
- When adding or changing a user-visible feature, check whether the operator
  help menu needs new or revised copy. Update it in the same PR when the feature
  changes what operators can do or need to understand; otherwise state that no
  help-menu change was needed.
- Prefer explicit adapters for data, AI, analytics, storage, and external APIs.
- Do not call Supabase, OpenAI, PostHog, Thaqalayn, Quran providers, or any
  future service directly from UI components.
- When making or changing an architecture, tooling, naming, provider, or
  design-system decision, explain the decision and why it was chosen. Include
  the tradeoff and what it means for future work.
- Preserve current Wilayah Presenter parity before expanding scope.
- Treat the live output as sacred: no loading screens, no silent clipping, and
  no AI-generated text going directly live.
- Ask when direction is materially ambiguous, especially around religious text,
  publishing, moderation, or cost-bearing AI usage.

## Quality Bar

- Run `pnpm verify` before a PR is considered ready.
- Capture screenshots for every UI-affecting PR and fix visible layout issues
  before review.
- For design changes, include rendered screenshots or durable screenshot links
  directly in the PR body. Local `tmp/screenshots` paths are working evidence
  only, not review evidence. Do not commit routine review screenshots to the
  repo.
- Add tests for domain rules, adapters, render contracts, and permissions.
- Document any provider setup the user must do before the phase starts.
- Use conventional commit messages in the format `type(area): message`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Abisco/wilayah-presenter-3.0`. See
`docs/agents/issue-tracker.md`.

### Triage labels

Default five canonical roles (`needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at the repo root. See
`docs/agents/domain.md`.

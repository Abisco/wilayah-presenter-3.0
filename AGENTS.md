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
- Follow `docs/agent-coding-practices.md` for PR sizing, comments, screenshot
  validation, and UI evidence.
- Follow `docs/naming-conventions.md` for file, symbol, schema, and event names.
- Follow `docs/design-system.md` for Tailwind-first styling and reusable
  component patterns.
- Follow `docs/stacked-pr-workflow.md` for stacked PRs. Use `gt` for stack
  tracking, restacking, and PR submission when available.
- Every implementation phase starts with a checked-in phase plan under
  `docs/plans/`.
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
- Run the `flow-tester` subagent for UI-affecting PRs and changes to output
  rendering, text fit, hotkeys or the live session, and cite its report as
  `docs/agent-coding-practices.md` describes under Flow Tests.
- Run the `operator-walker` subagent (`docs/qa/operator-walkthroughs.md`) for
  UI-affecting PRs and cite its friction log in the PR. A HIGH item blocks the PR.
- UI PRs also carry a side-by-side screenshot with the approved prototype at
  1440x900 and 1280x720, and meet the budgets in `docs/plans/console-reset.md`.
  Do not merge a UI-surface PR without the owner seeing those screenshots first,
  even under a standing "merge when good".
- Prototypes use real content volume and the real feature list, and are walked
  with the same task list before the owner reviews them.
- For design changes, include rendered screenshots or durable screenshot links
  directly in the PR body. Local `tmp/screenshots` paths are working evidence
  only, not review evidence. Do not commit routine review screenshots to the
  repo.
- Add tests for domain rules, adapters, render contracts, and permissions.
- Document any provider setup the user must do before the phase starts.
- Use conventional commit messages in the format `type(area): message`.

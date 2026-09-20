# Agent Policy

This project should be easy for future agents to work on without guessing.

## Project Scope

- This is a personal open-source project.
- Do not use Wonderly-specific tools, orgs, billing, naming, or assumptions.
- Keep provider accounts under the user's personal account unless explicitly
  told otherwise.

## Phase Process

Every implementation effort starts with:

1. A decision ticket on the wayfinder map (a GitHub issue; see
   `docs/agents/issue-tracker.md`).
2. Review the ticket's resulting spec against `docs/product-thesis.md` and
   `CONTEXT.md`.
3. Resolve the ticket, recording the spec as its closing comment.
4. Break the spec into small PR atoms.
5. For each PR atom, define tests, validation, provider setup, and user inputs.

Do not start broad implementation until the decision ticket is resolved into a
spec.

## PR Process

- Prefer a stack of readable PRs over one huge PR.
- A huge stack is acceptable if each PR is independently reviewable.
- Follow `docs/agent-coding-practices.md` for PR sizing and screenshot
  validation.
- Target PRs under roughly 10 files or 500 changed lines when practical.
- If a PR needs to exceed that budget, the phase plan must explain why and
  identify whether it can be split into docs, tooling, domain, UI, or test
  atoms instead.
- Each PR must include verification notes.
- UI-affecting PRs must include screenshot evidence or be marked not ready for
  UI review.
- Each PR gets two assistant review passes before it is considered ready.
- Mandatory findings must be fixed.
- Optional findings are fixed when they improve correctness, clarity, or future
  maintainability without derailing scope.
- The user decides what merges and when.

## When To Ask The User

Ask even when 95% confident if the decision affects:

- religious source authority
- Shia theological framing
- public publishing
- AI cost or AI access
- admin/moderation policy
- provider signup or billing
- irreversible data model choices
- visible UI direction for mosque operators

Do not ask for obvious implementation details that are already answered by the
docs, tests, or code patterns.

## Scope Control

The app is not replacing OBS or PowerPoint. If a proposed feature exists mainly
to create a complete media suite, defer it unless it directly helps operators
present contextual knowledge faster.

## AI Agent Ground Rules

- Never generate religious text as if it is authoritative source material.
- Never put AI output directly live.
- Never publish AI-assisted content without review.
- Preserve source citations.
- Keep costs disabled or capped by default.
- Prefer adapter interfaces over provider-specific code in features.

## Required Local Checks

Before marking work ready:

```bash
pnpm verify
```

If a check cannot run, document why.

# Stacked PR Workflow

## Decision

Use Graphite's `gt` CLI as the default stack tool for this repo.

The local installation currently identifies as Charcoal (`gt --version` reports
`0.2.4`), but it provides the Graphite-style branch stack commands we need:
branch tracking, parent/child relationships, restacking, stack logs, and PR
submission. Use GitHub CLI (`gh`) only as a fallback for PR creation or
inspection when `gt` auth/submission is unavailable.

Do not adopt Git Town for this repo unless we deliberately revisit this
decision. Git Town is a solid stacked-change tool, but it is not installed in
the current environment, while `gt` is already installed and working.

References:

- Graphite command reference: https://graphite.com/docs/command-reference
- Git Town stacked changes: https://www.git-town.com/stacked-changes.html

## Current Stack

The foundation work is stacked like this:

```text
main
  codex/phase-0-foundation
    codex/design-system-foundation
```

PRs must target their direct parent branch:

- `codex/phase-0-foundation` targets `main`.
- `codex/design-system-foundation` targets `codex/phase-0-foundation`.

If a child PR targets `main`, reviewers will see the parent PR's diff again.
Fix the PR base before asking for review.

## When To Stack

Create a stacked PR when the next change depends on the previous PR, or when a
large phase is best reviewed as a sequence of small PR atoms.

Do not stack unrelated work. Independent changes should branch from `main` so
they can merge in any order.

Good stacked atoms:

- phase plan
- repo tooling
- domain contract
- adapter implementation
- one UI workflow
- one renderer layout family
- screenshot/test update for a visible change

Bad stacked atoms:

- mixed backend, UI, docs, and provider setup in one branch
- unrelated cleanup hidden inside a feature branch
- a child PR that can be reviewed and merged independently

## First-Time Setup

Run this once per local clone:

```bash
gt repo init --trunk main --no-interactive
```

If a branch already exists and needs to be added to the stack, track it
explicitly:

```bash
gt branch track <branch> --parent <parent-branch> --no-interactive
```

For the current stack, that means:

```bash
gt branch track codex/phase-0-foundation --parent main --no-interactive
gt branch track codex/design-system-foundation --parent codex/phase-0-foundation --no-interactive
```

Graphite/Charcoal metadata is stored in `.git` for this setup. Do not copy it
into committed project files, and do not hand-edit it.

## Daily Commands

Inspect the current stack:

```bash
gt log short --stack
gt branch info --no-interactive
```

Create a child branch from the current branch:

```bash
gt branch create codex/<short-name>
```

Create a child branch and commit staged changes:

```bash
gt branch create codex/<short-name> --message "type(area): message"
```

Restack after changing a parent branch:

```bash
gt stack restack --no-interactive
```

Push and create/update PRs for the stack:

```bash
gt stack submit --draft --no-interactive --no-edit
```

Push and create/update only the current branch PR:

```bash
gt branch submit --draft --no-interactive --no-edit
```

Use `--dry-run` first when unsure:

```bash
gt stack submit --dry-run --no-interactive
```

## GitHub CLI Fallback

If `gt` cannot authenticate or submit a PR, use `gh` but preserve the same stack
shape:

```bash
git push --set-upstream origin <branch>
gh pr create --draft --base <parent-branch> --head <branch>
```

Before creating the PR, verify:

```bash
gt branch info --no-interactive
git diff --stat <parent-branch>...HEAD
```

The diff must show only the current PR atom, not the whole stack.

## Agent Rules

- Keep using ordinary `git status`, `git diff`, `git add`, and `git commit` for
  normal editing.
- Use `gt` for stack-aware operations: tracking, creating child branches,
  restacking, stack inspection, and stack submission.
- Before opening a PR, run `gt log short --stack` and confirm the PR base is the
  direct parent branch.
- Keep each branch focused on one review theme.
- Prefer a new child branch over expanding an existing PR beyond its size
  budget.
- If a parent PR changes after review, restack children before pushing them.
- If stack tooling is missing, stop and document the fallback commands used in
  the PR body.

## PR Body Checklist

Every stacked PR should include:

- stack position, for example `Stack: main -> phase 0 -> design system`
- parent PR/base branch
- what this PR deliberately excludes because it belongs in another stack atom
- tests run
- screenshots for UI work

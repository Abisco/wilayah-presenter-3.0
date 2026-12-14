# Agent Coding Practices

These rules apply to every coding agent working in this repo.

## Reviewable PRs

Break implementation into reviewable PRs. The default target is:

- roughly 10 files or fewer
- roughly 500 changed lines or fewer
- one clear review theme per PR

Prefer a small stack over one large PR. Good stack slices include:

- phase plan only
- tooling/config only
- domain contracts and tests
- data adapters and tests
- one UI workflow
- one renderer/output layout family
- docs update for the feature just built

If a PR needs to exceed the size target, the phase plan and PR body must explain
why it cannot be split further. "It was faster" is not a valid reason.

## Stacked PRs

Use `docs/stacked-pr-workflow.md` for stacked work. The default stack tool is
Graphite's `gt` CLI.

Before creating or updating a stacked PR:

- run `gt log short --stack`
- confirm the current branch's parent with `gt branch info --no-interactive`
- confirm the PR base is the parent branch, not always `main`
- run `git diff --stat <parent-branch>...HEAD` to verify the review diff is
  only this PR atom

If `gt` submission fails, use `gh pr create --base <parent-branch> --head
<branch>` as the fallback and state that fallback in the PR body.

## UI Screenshot Validation

Every UI-affecting PR must include screenshot validation before it is considered
ready. This includes CSS, layout, output rendering, controls, navigation, and
copy changes that affect visible screens.

Every design-changing PR body must include the screenshots directly, either as
rendered Markdown images or durable links to attached PR assets. Local
`tmp/screenshots/...` paths are useful while working, but they are not enough
for review because they do not render for reviewers on GitHub.

Preferred evidence is a GitHub-uploaded image attachment in the PR body. When
the user is actively reviewing design in chat, also show screenshots directly in
the session. Do not check screenshot images into the repository for routine
design review; repository images are only acceptable when they are intentional
product assets, fixtures, or explicit long-lived test baselines.

Minimum screenshot set:

- desktop operator viewport
- narrow viewport
- any changed live-output layout
- lower-third over a busy/video-like background when lower-third behavior is
  affected

For each screenshot pass, the agent must check:

- no horizontal overflow
- no clipped headings or controls
- no overlapping text
- live output remains visually dominant where relevant
- the default path feels modern and approachable, not like a dense admin panel
- advanced controls are hidden or grouped unless they are needed for the main
  flow
- Arabic and translation text remain readable
- long text has a deliberate behavior
- user-visible feature changes have checked whether the operator help menu needs
  an update

If screenshots reveal issues, fix them before asking for review. If screenshot
capture tooling fails, either fix the tooling or explicitly mark the PR as not
ready for UI review.

PR body screenshot format:

```md
## Screenshots

### Desktop

![Desktop operator viewport](https://github.com/user-attachments/assets/<desktop-attachment-id>)

### Narrow

![Narrow operator viewport](https://github.com/user-attachments/assets/<narrow-attachment-id>)

### Live Output

![Lower third over busy background](https://github.com/user-attachments/assets/<lower-third-attachment-id>)
```

When the PR changes an existing design, include before/after screenshots when
practical. If there is no meaningful before state, include after screenshots and
say why.

## Flow Tests

Run the `flow-tester` subagent (`.claude/agents/flow-tester.md`) before a PR is
ready when the PR is UI-affecting or changes output rendering, text fit,
hotkeys or the live session. Brief it with a diff summary, such as the output of
`git diff --stat main...HEAD`. Add a port and a session prefix when other runs
share the machine. It picks flows from the table in `docs/qa/README.md`, runs
them, and replies with a report of about 30 lines.
In a harness without project subagents, start a subagent whose prompt is the
body of that file followed by the brief.

Cite the report in the PR body:

- Paste the report as a `text` block under `## Validation`.
- Upload the screenshots of failed steps, and the evidence the flow doc lists,
  under `## Screenshots`.
- For each FAIL or INCONCLUSIVE step, say whether this PR caused it. A failure
  that `main` already has needs a linked issue. Any other failure blocks ready.

- Decision: a subagent with only `Bash` and `Read` runs catalogued flows and
  returns a report in a fixed format. PRs cite that report instead of
  describing what the author clicked.
- Why: a browser run fills context with snapshots, logs and screenshots. In the
  agent that wrote the change, that crowds out the change. A separate agent that
  holds one or two flow docs keeps the cost out, and a fixed format makes runs
  comparable across PRs.
- Tradeoff: only scripted flows give repeatable results. Stubs are driven by
  hand and are weaker evidence. Each dogfood run in #198 took one to two
  minutes and one Chrome. On a host short of memory the browser can die and
  leave steps INCONCLUSIVE. Changes in areas no row covers get no run.
- Consequence: when you add a flow doc or move a file the table names, update
  the table in the same PR. `pnpm test` fails until you do. When a UI change
  lands in an area no row covers, say so in the PR body.
- Revisit trigger: CI runs the scripted flows, or reports need more than 30
  lines to be useful.

## Sharing Visual Evidence

When the user asks about design, visuals, clutter, layout quality, or "how it
looks", provide screenshots directly in chat and ask design questions before
locking in the direction.

Do not rely only on a verbal description for UI work. The agent should look at
the rendered page and give its own critique.

## Styling Pattern

Follow `docs/design-system.md`.

New UI work should be Tailwind-first. Avoid page-level CSS files. If a class
group repeats or needs variants, promote it into `@wilayah/ui` instead of
copying classes or adding reusable CSS.

Reusable UI should expose folder-level imports through `index.ts`, such as
`@wilayah/ui/components/button`. Do not import component implementation files
from outside their folder.

## Naming

Follow `docs/naming-conventions.md`.

New files and folders should use `kebab-case` where possible. TypeScript symbols
should use idiomatic `PascalCase` for types/components and `camelCase` for
functions, variables, and properties.

## File and module size

`pnpm lint` fails when a `.ts` or `.tsx` file has more than 500 lines. Blank
lines and comments do not count. Test files count. `.d.ts` files, `*.test-data.ts`
snapshots, and the corpus fixtures in `packages/data/src/corpus/fixtures/` are
exempt.

- Decision: ESLint `max-lines` caps each source file at 500 counted lines. The 18
  files that were already longer are listed in `grandfatheredMaxLines` in
  `eslint-file-length.config.js`, each at its size when the cap landed.
- Why: `presenter-app.tsx` reached 4,478 lines across many small PRs. A small PR
  does not stop one file from growing PR after PR. Neither a person nor an agent
  can read a file that size in one pass.
- Tradeoff: a change that adds lines to a file at its limit must first move code
  out of that file, so the PR grows. Each listed limit is exact, so a PR that
  shrinks a listed file also edits its entry.
- Consequence: split a file by responsibility before it reaches 500 lines. When
  you shrink a listed file, `pnpm test` fails in
  `eslint-file-length.config.test.ts` and prints the new count. Set the entry to
  that count. Delete the entry once the file is at 500 lines or fewer. Do not
  raise an entry or add a new one. Add generated files and data snapshots to the
  exempt patterns in `eslint-file-length.config.js` instead.
- Revisit trigger: an exempt pattern starts to hide hand-written code, or the
  cap forces splits that make code harder to follow.

## Comments

Names and types say what code does. A comment says why. Write one only for a
constraint the code cannot show: a provider quirk, an ordering requirement, a
workaround, a deliberately swallowed error. Keep it to a line or two beside the
code it explains.

- Delete comments that restate the code, narrate a change, or label a section.
- Give internal code no JSDoc. Its names and types are the contract.

```ts
try {
  // Restates the code. Delete it.
  // Send the notification.
  await notifications.notify(report, receipt)
} catch {
  // Explains a constraint. Keep it.
  // Feedback persistence is the durable path. Email is a best-effort alert.
}
```

`pnpm comments:check` runs in `pnpm verify`. It fails a file whose comment lines
pass the allowance and share limit in `scripts/comment-ratio.ts`, and skips
fixtures and generated files. Fix a failure by deleting comments. Changing the
limits is a maintainer decision in its own PR.

The check counts lines. It cannot judge quality, so one restating comment in a
large file passes it. Review covers that: the reviewer reads every added comment
and asks for its deletion when it restates code.

- Decision: comments explain why, and a line-count check in `pnpm verify` backs
  that up.
- Why: agents write the code and the maintainer reads it rarely, so a comment
  that restates code costs reading time and goes stale.
- Tradeoff: explanation moves into names, tests, docs, and PR text, and the
  check only catches comment-heavy files, not bad single comments.
- Consequence: new files carry few or no comments. A file that needs long
  explanation moves it to `docs/` instead.
- Revisit trigger: the check flags a file whose comments are all genuine why
  comments, or review keeps finding comment-heavy code the check misses.

## Decision Rationale

When an agent makes or changes an architecture, tooling, naming, provider,
testing, deployment, or design-system decision, document the rationale in the
phase plan, PR body, or relevant docs.

Use this shape:

- Decision: what we are standardizing on
- Why: why this fits Wilayah Presenter
- Tradeoff: what gets worse or more constrained
- Consequence: what future code should do because of this decision
- Revisit trigger: what would make us reconsider

Be direct when correcting terminology or assumptions. The goal is to help the
user learn, not to smooth over meaningful distinctions.

## Alignment Before Commit

Before committing a plan update, implementation change, architecture decision,
UI direction, provider choice, naming convention, or workflow rule, stop and
grill the user on the assumptions that would be hard to unwind later.

This checkpoint should happen before the git commit, not after the PR is opened.
It should include:

- the decision being locked in
- what alternatives were considered
- what will become harder to change later
- what scope is explicitly not included
- what the agent needs the user to confirm or reject

Small mechanical fixes can proceed only when they do not introduce a new
decision and do not change product behavior. If there is any doubt, ask.

## PR Readiness

A PR is not ready until:

- the phase plan atom matches the work
- the PR is small enough to review or explains why it is not
- `pnpm verify` passes, unless a failure is documented and accepted
- UI screenshots are captured for visible changes
- user-visible feature changes either update the operator help menu or state
  that no help-menu change was needed
- design-changing PRs include rendered screenshots or durable screenshot links
  in the PR body
- mandatory review findings are fixed
- remaining questions for the user are listed plainly

## Continuous Integration

`.github/workflows/verify.yml` runs `pnpm verify` (lint, typecheck, test,
build) on every pull request and on every push to `main`. The check is named
`pnpm verify`.

- Decision: one GitHub Actions job runs the same `pnpm verify` agents run
  locally, on Node 22 with the pnpm version from `packageManager`. It caches
  the pnpm store and TypeScript incremental output (`packages/*/dist` and the
  `*.tsbuildinfo` files).
- Why: the "`pnpm verify` before ready" rule was honour-system only. One job
  that mirrors the local script means a red check reproduces with one local
  command.
- Tradeoff: lint, typecheck, test, and build run serially in one job, so a lint
  failure hides later failures until it is fixed. Pushes to `main` run the job
  again, because Actions only shares a cache across pull requests when it was
  saved on `main`.
- Consequence: new checks belong in `pnpm verify` so local and CI stay the
  same. Checks that need a browser, such as `mock-run:display-stability`, get
  their own job.
- Revisit trigger: the job takes long enough that parallel jobs would pay for
  their extra install time.

## Import Boundaries

`eslint-import-boundaries.config.js` turns the layer rules into lint errors, so
`pnpm verify` fails when a layer leaks. Each error names the layer to go
through instead.

Where code lives in `apps/web/src`:

- `areas/<area>/components/` and area root pages: UI.
- `areas/<area>/hooks/`: React state and effects that connect UI to services.
- `areas/<area>/services/`: app business logic and adapters (Supabase,
  PostHog, notification providers). No React.
- `lib/`: framework-free helpers shared by more than one area. There is no
  `utils` folder; a helper used by one area lives in that area's services.

Rules that need no React or app context belong in packages:
`@wilayah/domain` for product rules, `@wilayah/presenter` for render contracts,
`@wilayah/data` and `@wilayah/ai` for adapters, `@wilayah/ui` for presentational
components.

| Layer                      | May import                             | Must not import                                                         |
| -------------------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| components, root pages     | hooks, services, `lib`, packages       | `@wilayah/data` or `@wilayah/ai` values, provider SDKs, Supabase client |
| hooks                      | services, other hooks, `lib`, packages | components, area barrels or pages, adapters                             |
| services                   | other services, `lib`, packages        | React, hooks, components, area barrels or pages                         |
| `lib`                      | packages, other `lib` modules          | areas, React                                                            |
| domain, presenter packages | `@wilayah/domain`                      | apps, functions, React, `@wilayah/ui`, adapters, provider SDKs          |
| `@wilayah/ui`              | React, packages it depends on          | apps, functions, adapters, provider SDKs                                |
| other packages             | packages they depend on                | apps, functions, React, `@wilayah/ui`                                   |

Hooks and services import another area through its layer folder
(`../../auth/hooks`), not its barrel, because barrels re-export components.
Type-only imports of adapter contracts are allowed in components and hooks.
Test files are exempt.

`importBoundaryAllowlist` lists the files that broke a rule when the lint
landed. Once a listed file is fixed, `pnpm test` fails in
`eslint-import-boundaries.config.test.ts` until its entry is deleted. Never add
an entry.

- Decision: `@typescript-eslint/no-restricted-imports`, one regex block per
  layer folder, in `eslint-import-boundaries.config.js`.
- Why: typescript-eslint is already installed and its version of the rule
  allows type-only imports, so components can name repository contracts
  without calling adapters. No new dependency.
- Tradeoff: rules match import paths, so they rely on the folder names above.
  Code outside those folders is unchecked, and an allowlist entry exempts the
  whole file from its layer rule, not one import.
- Consequence: new app code goes in a layer folder so the rules see it. Do not
  re-export an adapter through services to get past the lint; move the logic
  that calls it into services.
- Revisit trigger: the rules need per-area exceptions, or a dependency-graph
  tool such as `eslint-plugin-boundaries` would replace several regexes.

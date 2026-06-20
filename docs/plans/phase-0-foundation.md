# Phase 0 Foundation Plan

Status: in progress  
Owner scope: personal project  
Date: 2026-06-20

## Goal

Create the repo foundation, architecture rules, typed product contracts, and
quality gates needed before rebuilding Wilayah Presenter. Phase 0 should make
future PRs smaller and safer.

## Non-Goals

- no production replacement
- no Supabase schema yet
- no full Quran import yet
- no Tauri shell yet
- no AI feature UI
- no public publishing

## Work Atoms

### Atom 1: Monorepo And Tooling

Goal: set up pnpm workspaces, strict TypeScript, lint, tests, and build scripts.

Files:

- `package.json`
- `pnpm-workspace.yaml`
- `tsconfig*.json`
- `eslint.config.js`
- `vitest.config.ts`
- package manifests

Tests:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`

### Atom 2: Product Contracts

Goal: define domain, presenter, data, AI, importer, config, and UI package
boundaries.

Files:

- `packages/domain`
- `packages/presenter`
- `packages/data`
- `packages/ai`
- `packages/importers`
- `packages/config`
- `packages/ui`

Tests:

- domain direction and permission helpers
- presenter frame building and live-output validation
- repository search
- AI entitlement decisions
- import validation

### Atom 3: Documentation And Agent Rules

Goal: check in the high-level plan and implementation guardrails.

Files:

- `AGENTS.md`
- `docs/master-plan.md`
- `docs/architecture.md`
- `docs/agent-policy.md`
- `docs/pr-review-rubric.md`
- `docs/testing-guide.md`
- `docs/code-style.md`
- provider/policy docs

Validation:

- docs answer the user's current architecture, process, cost, provider, and
  scope questions
- docs explicitly state this is a personal project

### Atom 4: Web Shell

Goal: replace the Vite demo with a small operator-console shell that proves the
workspace and design direction.

Files:

- `apps/web/src/App.tsx`
- `apps/web/src/App.css`
- `apps/web/src/index.css`

Validation:

- local dev server starts
- screenshot is reviewed
- shell is calm, not cluttered
- live output preview is visually dominant

## Inputs Needed From User

Not required for this code foundation. Before deployment:

- personal GitHub repo location
- Cloudflare account/domain access
- whether to create `beta.wilayahpresenter.com` now

Before Phase 1:

- Quran source/licensing decision
- exact visual direction for default lower thirds
- whether web multi-window is enough before Tauri

## Success Criteria

- `pnpm verify` passes
- first-screen web shell runs locally
- all Phase 0 docs are checked in
- branch is ready for user review
- next phase can begin with a dedicated Phase 1 plan

## Risks

- over-documenting instead of shipping parity
- under-documenting source and AI rules
- making UI look polished but not operator-useful
- building provider-specific code too early

## Follow-Up Phase 1 Plan Must Decide

- Quran data source
- exact v2 parity checklist
- first route structure
- state management approach
- browser automation tool for screenshots
- local persistence format
- output-window sync approach

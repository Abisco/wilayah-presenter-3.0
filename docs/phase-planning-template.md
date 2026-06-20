# Phase Planning Template

Copy this file into `docs/plans/phase-N-name.md`.

## Phase

Name:

Status:

Owner:

Date:

## Goal

What this phase accomplishes in one paragraph.

## Non-Goals

What this phase explicitly does not do.

## Inputs Needed From User

- provider setup
- source decisions
- design direction
- cost approvals
- beta tester access

## Success Criteria

- measurable outcome
- tests passing
- screenshots or demos
- docs updated
- user review completed

## Work Atoms

Each atom should be a readable PR.

## Architecture Decisions

List any architecture, tooling, naming, provider, testing, deployment, or
design-system decisions introduced by this phase.

For each decision include:

- Decision:
- Why:
- Tradeoff:
- Consequence:
- Revisit trigger:

## Stack Plan

State whether this phase uses independent PRs or a stack.

If stacked, define the branch order:

```text
main
  codex/example-parent
    codex/example-child
```

Each atom must name its intended parent branch.

## PR Size Budget

Target:

- files changed:
- changed lines:
- screenshot evidence needed:

If this atom is expected to exceed roughly 10 files or 500 changed lines,
explain why it should not be split further.

### Atom 1

Goal:

Parent branch:

Files likely touched:

Tests:

Validation:

Provider/user setup:

Review risks:

### Atom 2

Goal:

Parent branch:

Files likely touched:

Tests:

Validation:

Provider/user setup:

Review risks:

## Test Plan

Unit:

Integration:

Browser:

Visual:

PR body screenshot evidence:

Manual:

## Design Checklist

- operator can identify the live output first
- primary action is obvious
- no unnecessary panels
- default path feels simple for non-technical volunteers
- power-user controls are progressively disclosed
- visual controls or icons replace text-heavy settings where useful
- lower-third readable over busy video
- long text has a safe behavior
- no text overlap

## Rollback Plan

How this phase can be backed out or hidden.

## Open Questions

Questions that must be answered before implementation.

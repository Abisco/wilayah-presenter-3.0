# PR Review Rubric

Use this for every PR.

## Blocking Findings

These must be fixed before merge:

- live output can show a loading state
- text can silently clip or overlap in supported layouts
- UI directly calls external providers instead of adapters
- religious content lacks source metadata where required
- AI can publish, save as source of truth, or go live without review
- permissions allow cross-workspace data access
- guest/individual/workspace access rules are bypassed
- tests are missing for behavior-bearing domain or permission changes
- implementation ignores the phase plan
- code introduces provider lock-in where an adapter was expected
- PR exceeds the phase-plan size budget without a written reason or obvious
  bootstrap necessity
- UI-affecting PR lacks screenshot evidence
- screenshot evidence shows clipping, horizontal overflow, or text overlap

## Strong Findings

Usually fix before merge unless the user explicitly defers:

- UI is visibly more cluttered than the previous equivalent flow
- UI feels like a dense admin dashboard or technical control booth when a guided
  presentation flow would work
- repeated logic should become a domain helper
- async errors are dropped
- search or playlists cannot support mixed content later
- feature flags or config are used where a simple constant would do
- brittle string parsing is used where structured data is available
- names hide religious/source meaning

## Optional Findings

Fix when cheap:

- copy is unclear
- small CSS cleanup
- low-risk accessibility improvement
- test naming clarity
- doc wording improvement
- import order or file organization

## Review Passes

Pass 1: correctness and product fit.

- Does this solve the phase-plan atom?
- Does it preserve v2 parity?
- Does it avoid scope creep?
- Are source and permission rules respected?

Pass 2: maintainability and UX quality.

- Can a future agent extend this safely?
- Is the UI modern, guided, and approachable for non-technical mosque
  volunteers?
- Are tests meaningful?
- Are docs updated where needed?

## PR Description Checklist

Each PR should state:

- what changed
- what did not change
- screenshots for UI work
- tests run
- provider setup needed from the user
- known follow-ups

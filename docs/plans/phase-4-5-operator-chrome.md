# Phase 4.5: Operator Chrome, Tooltips, And Help

Status: in progress

Parent phase: after Phase 4 presentation-template controls and before the
Phase 4.6 mobile controller pass.

## Goal

Reduce operator surface clutter before deck-builder controls add more UI. The
operator should see one obvious live path, understand compact controls through
tooltips/help, and keep the preview as the visual anchor.

## Product Decisions

- `Present` is the primary top-right action, and Browse/Playlist can sit beside
  it because presentation mode directly changes live next/previous behavior.
- `Create` remains available as a Session tab, so it should not also occupy the
  header.
- Browse/Playlist mode remains visible because it changes next/previous
  behavior. It is core operator chrome, not a secondary setting.
- Feedback, theme, and help are secondary actions. They can be icon-first with
  tooltips.
- Help should be a compact popover, not a documentation page.
- Help and tooltip copy must never render on the live output route.

## Scope

Must ship:

- remove redundant top-level `Create`
- move secondary actions out of the primary action cluster while keeping
  Browse/Playlist with `Present`
- add compact feedback, operator theme, and help controls
- add a help popover covering Browse, Playlist, Present, search filters,
  Display, Create/custom content, and feedback
- add tooltips/titles to icon-only or unclear operator controls
- tighten routine operator-control density where it is still visually heavy

Out of scope:

- full mobile controller redesign
- account-backed help/feedback destination
- global design-system redesign
- deck-builder controls

## PR Shape

One focused PR stacked on `codex/phase-4-template-controls`:

```text
codex/phase-4-template-controls
  codex/phase-4-operator-chrome
```

This PR should stay small enough to review quickly. If mobile layout changes
grow beyond header compression and screenshots, move them to Phase 4.6.

## Validation

- `pnpm lint`
- `pnpm typecheck`
- focused tests if component behavior changes require them
- browser screenshot at desktop booth viewport
- browser screenshot at a narrow/mobile viewport
- screenshot with help popover open

## Success Criteria

- `Present` remains visually the obvious primary action, with Browse/Playlist
  adjacent as live navigation mode.
- Header no longer duplicates `Create`.
- Secondary controls are present but quiet.
- New operators can find quick explanations without visible page clutter.
- No horizontal overflow appears in desktop or narrow screenshots.
- The live output route is unaffected.

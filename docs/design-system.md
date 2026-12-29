# Design System Rules

This file covers how to build UI. For what the operator console should feel like
and where design effort goes, see [design-brief.md](design-brief.md).

## Decision

Use Tailwind as the default styling language for the app.

Plain CSS should be rare. It is allowed for Tailwind imports, theme tokens,
global document defaults, font-face declarations, and browser-level edge cases
that Tailwind cannot express cleanly. Component styling belongs in React
components and typed variants, not in page CSS files.

## Core Pattern

Use this stack for reusable UI:

- Tailwind utilities for styling
- `class-variance-authority` for typed component variants
- `clsx` plus `tailwind-merge` through the shared `cn` helper
- `@wilayah/ui` for primitives and repeated visual patterns

The first primitives are:

- `Button`
- `Badge`
- `Panel`
- `TextField`
- `SectionHeading`
- `LayoutChoice`

Add new primitives when a visual pattern repeats or when it has states,
variants, accessibility rules, or behavior that should be consistent across the
app.

## Import Boundaries

Each reusable component gets its own folder with an `index.ts` public boundary:

```text
packages/ui/src/components/button/
  button.tsx
  index.ts
```

Consumer imports should target the folder boundary, not the implementation file:

```ts
import { Button } from '@wilayah/ui/components/button'
import { TextField } from '@wilayah/ui/components/text-field'
```

Screens and larger app sections that use several primitives should import from
the curated component barrel:

```ts
import { Badge, Button, Panel, TextField } from '@wilayah/ui/components'
```

Decision: app-facing UI imports should prefer `@wilayah/ui/components` when a
screen needs multiple primitives.

Why: one curated component barrel keeps screens readable and avoids six or ten
consecutive imports from the same package. The package export map is still the
boundary, and implementation files remain private.

Tradeoff: barrels can hide exact file dependencies if they become too broad.
Consequence: keep `@wilayah/ui/components` limited to stable primitives and
variants. Do not export app-specific composites from it.

Revisit trigger: if bundle analysis shows tree-shaking problems, circular
dependencies appear, or the component barrel starts accumulating unrelated
helpers.

Avoid importing implementation paths:

```ts
import { Button } from '@wilayah/ui/components/button/button'
import { TextField } from '@wilayah/ui/components/text-field/text-field'
```

Inside a package or folder, use relative imports for local implementation files.
Across package boundaries, use package subpath exports.

Per-component subpaths remain available for targeted imports, tests, and package
internals. The root `@wilayah/ui` export exists as a convenience boundary, but
app screens should generally use `@wilayah/ui/components` for React primitives
and specific subpaths like `@wilayah/ui/lib/cn` for non-component utilities.

## CSS Rule

Do not add page-specific CSS files for new UI work.

Allowed CSS:

- `apps/web/src/index.css` for Tailwind import, theme tokens, and global base
  styles
- future package-level CSS only when a third-party library or browser API
  requires it
- focused one-off CSS with a PR note explaining why Tailwind or a component was
  the wrong tool

Before adding reusable CSS, ask:

1. Is this actually a component?
2. Is this a component variant?
3. Is this a layout primitive?
4. Is this a live-output renderer rule that belongs in the presenter layer?

If the answer is yes, create or extend a component instead of adding CSS.

## Tailwind Usage

Use Tailwind directly for page composition:

- grid structure
- spacing between page regions
- responsive layout
- one-off positioning in a preview or prototype

Use `@wilayah/ui` for reusable controls:

- buttons
- inputs
- badges/status
- panels
- selectable layout cards
- menus, tabs, toggles, sliders, and dialogs once they exist

## Tooltips And Help

Icon-only buttons, compact controls, and controls whose outcome is not obvious
must have a tooltip. Prefer a familiar icon plus tooltip over visible helper
copy when the operator already has enough context.

The operator header should reserve the top-right corner for the primary action
path, currently the **Output** button that opens the output window, plus the
follow room button. Presenting a slide is a stage control (the **Present**
button under the preview), not a header one, and there is no Browse/Playlist
mode control. Secondary actions such as feedback, operator theme, and help
should live in lower-priority locations and may be icon-first with tooltips.

Button and text density should match action importance. Primary live actions can
stay comfortable and prominent, but routine desktop controls should use compact
variants so the operator is not visually overwhelmed. Operator headings and
button labels should be smaller than output text; do not use presentation-scale
type for non-output chrome. Do not shrink controls so far that mobile tap
targets become unreliable; desktop density and mobile tap targets may need
separate variants.

Add a compact help popover/menu when a workflow needs explanation. It should
explain concepts like selected versus on air, which list the arrows follow
(Library or Queue), Present/output behavior, scoped search, next/previous
behavior, display settings, create/custom content, and
feedback. Help and tooltip copy must never render on the live output route.

Every user-visible workflow change must include a help-menu check. If the change
adds a concept, mode, control group, or operator decision, update the help
popover in the same PR. If no update is needed, say so in the phase plan or PR
body.

Do not concatenate class strings manually. Use `cn`.

Avoid long repeated class lists. If the same class group appears twice, it is a
candidate for a component or variant.

## Ownership And Editability

Built-in defaults must be visibly different from user-owned saved items.

- Built-in styles, quick starts, corpus defaults, and platform-curated examples
  are usable but not directly editable by ordinary operators.
- If a built-in item can be customized, the UI must say that the operator is
  saving a new copy, not editing the built-in original.
- User-owned saved items may expose `Edit`, `Update saved`, and `Save as new`
  actions when the backing storage supports updates.
- If an item is not editable, explain why in compact copy or a tooltip. Do not
  silently hide edit affordances in a way that feels broken.
- Avoid overloading the word `template` in visible UI. Prefer user-facing nouns
  such as `Visual style`, `Quick start`, `Layout`, or `Saved style` when they
  clarify what the operator is changing.

## Variants

Use CVA variants when a component has meaningful product states:

- intent: primary, secondary, quiet, destructive
- size: small, medium, large, icon
- tone: neutral, success, warning, danger
- selected/active/current
- density: compact, comfortable

Do not create variants for one-off page layout differences. Keep those at the
call site.

Keep variant definitions in kebab-case `.ts` files next to the component, for
example `button-variants.ts`. Component `.tsx` files should export React
components and types, not non-component variant constants. This keeps Vite Fast
Refresh from invalidating modules during local design work.

## Tokens

Theme tokens live in Tailwind `@theme` definitions and should map to product
language:

- `ink`
- `muted`
- `paper`
- `surface`
- `soft`
- `line`
- `saffron`
- `green`
- `blue`
- `red`

Use semantic names in components instead of hard-coded hex values. Arbitrary
values are acceptable for one-off presenter previews, but repeated colors must
be promoted into tokens.

## Review Checklist

For every UI PR:

- no new page-level CSS unless explicitly justified
- repeated Tailwind class groups are components or variants
- primitives expose clear variants instead of boolean prop soup
- icon-only buttons have accessible labels
- focus states are visible
- screenshots cover desktop and narrow viewports
- lower-third and live-output changes are checked over a busy background

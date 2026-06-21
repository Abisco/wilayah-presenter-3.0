# Design System Rules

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
path, currently `Present`, plus truly presentation-critical controls. Secondary
actions such as feedback, operator theme, and help should live in lower-priority
locations and may be icon-first with tooltips.

Add a compact help popover/menu when a workflow needs explanation. It should
explain concepts like Browse vs Playlist, Present/output behavior, search
filters, next/previous behavior, display settings, create/custom content, and
feedback. Help and tooltip copy must never render on the live output route.

Do not concatenate class strings manually. Use `cn`.

Avoid long repeated class lists. If the same class group appears twice, it is a
candidate for a component or variant.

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

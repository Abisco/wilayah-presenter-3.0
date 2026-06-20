# Naming Conventions

These conventions are the default for new code. Existing files that do not
match are grandfathered until they are touched for a related reason. Do not
create churn-only PRs just to rename old files unless the phase plan calls for
it.

## Files And Folders

Use `kebab-case` for new files and folders where we control the name.

Good:

```text
content-item.ts
hadith-search-adapter.ts
output-preview.tsx
text-field/
layout-choice/
button-variants.ts
```

Terminology:

- `kebab-case` uses hyphens: `text-field.tsx`
- `snake_case` uses underscores: `text_field.tsx`

Use `kebab-case` for files and folders because paths behave like URL segments:
they are easy to scan, do not depend on letter casing, and match common
frontend/package import conventions. Use `snake_case` for database and
serialized domain values because that matches Postgres and keeps stored values
stable across languages.

Allowed exceptions:

- `index.ts` and `index.tsx` for folder public boundaries
- framework and tool files such as `package.json`, `tsconfig.json`,
  `vite.config.ts`, `pnpm-lock.yaml`, `README.md`, and `AGENTS.md`
- generated files
- external provider files whose names are dictated by the provider
- public URL slugs and Git branches, which use `kebab-case`

For reusable UI, consumers import folder boundaries:

```ts
import { Button, TextField } from '@wilayah/ui/components'
```

Do not import implementation files from outside their folder:

```ts
import { TextField } from '@wilayah/ui/components/text-field/text-field'
```

## TypeScript Symbols

Use `PascalCase` for:

- React components: `OutputPreview`
- types and interfaces: `ContentItem`, `HadithSearchAdapter`
- schemas: `ContentItemSchema`
- classes, if we ever need them

Use `camelCase` for:

- functions: `buildPresentationFrame`
- variables: `selectedLook`
- object properties: `workspaceId`
- React hooks: `usePlaylistQueue`
- exported constants that are values, maps, or arrays:
  `defaultOutputLooks`, `contentKinds`

Use `SCREAMING_SNAKE_CASE` only for:

- environment variables: `VITE_POSTHOG_KEY`
- true process-level constants that mirror environment variable names

Do not use Hungarian prefixes or interface prefixes such as `IContentItem`.

## Booleans And Actions

Boolean names should read like a question:

- `isLive`
- `hasWorkspaceAccess`
- `canPublish`
- `shouldAutofitText`

Function names should start with a verb when they do work:

- `buildPresentationFrame`
- `validateFrameForLiveOutput`
- `searchHadith`
- `createPlaylistEntry`

Avoid vague names:

- `handleThing`
- `doStuff`
- `processData`
- `manager`
- `utils`

Event handlers may use `handle` only at UI boundaries:

```tsx
function handleSearchSubmit() {}
```

## Domain Values

Use `snake_case` for internal string literal values, enum-like values, analytics
event names, and permission roles:

```ts
type ContentKind = 'quran_verse' | 'workspace_announcement'
type WorkspaceRole = 'workspace_admin' | 'workspace_editor'
```

Known early-code exception: some phase-0 output look values currently use
`kebab-case` strings. Do not copy that pattern into new domain values. Migrate
those values intentionally when touching the renderer contract.

Use `kebab-case` for public URL slugs:

```text
/library/ziyarat-warith
```

## Database And Schemas

Use `snake_case` for database tables, columns, indexes, constraints, functions,
and migration files.

Tables are plural nouns:

```text
content_items
playlist_entries
workspace_memberships
```

Columns are descriptive:

```text
id
workspace_id
created_at
updated_at
published_at
moderation_state
```

Foreign keys use `<entity>_id`:

```text
content_item_id
playlist_id
workspace_id
```

Indexes and constraints include table and column context:

```text
content_items_workspace_id_idx
playlist_entries_playlist_id_position_key
```

Migration files should start sortable:

```text
20260701093000-create-content-items.sql
```

Application TypeScript objects use `camelCase`. Database row types use
`snake_case` only at the adapter boundary. Do not leak raw database rows into UI
components.

## API And Analytics

Internal TypeScript request/response objects use `camelCase`.

Provider payloads may use the provider's native casing, but adapters must map
them into application types before they cross package boundaries.

Analytics event names use `snake_case`:

```ts
track('content_searched', { contentKind: 'quran_verse' })
```

Analytics property keys use `camelCase` in app code. Provider adapters can map
them if a tool requires a different convention.

## Tests

Test files mirror the subject name and use `.test.ts` or `.test.tsx`:

```text
build-presentation-frame.test.ts
text-field.test.tsx
```

Test names should describe behavior, not implementation:

```ts
it('keeps loading states out of live output', () => {})
```

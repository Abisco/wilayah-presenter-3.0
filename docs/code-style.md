# Code Style

## Good Code

Good code makes product rules obvious.

```ts
const decision = decideAiUsage(request, entitlement)

if (!decision.allowed) {
  return showAiDisabledMessage(decision.reason)
}
```

Good code uses adapters:

```ts
export interface HadithSearchAdapter {
  search(query: HadithSearchQuery): Promise<readonly HadithSearchResult[]>
}
```

Good code keeps UI declarative:

```tsx
<OutputPreview frame={frame} look={selectedLook} />
```

Good code names religious/source concepts directly:

```ts
type SourceKind = 'quran' | 'thaqalayn' | 'curated_shia_library' | 'manual'
```

## Bad Code

Bad code hides provider coupling in UI:

```tsx
await fetch('https://www.thaqalayn-api.net/api/search?q=' + query)
```

Bad code uses magic strings:

```ts
if (role === 'admin') publish(item)
```

Bad code treats AI as source material:

```ts
const dua = await ai.generateText(prompt)
await publish(dua)
```

Bad code lets output fail live:

```tsx
return isLoading ? <Spinner /> : <LiveOutput item={item} />
```

## Async Rules

- Await promises unless intentionally fire-and-forget.
- Fire-and-forget must be wrapped with a named helper that handles errors.
- Repository methods return promises even for in-memory implementations so UI
  code does not change when persistence changes.

## Structure Rules

- Keep domain types in `packages/domain`.
- Keep rendering contracts in `packages/presenter`.
- Keep provider integrations behind adapters.
- Keep app screens in app-local feature folders once routes exist.
- Avoid large generic utility folders.
- Add abstractions only when they protect a real boundary or remove repeated
  product logic.
- Follow `docs/naming-conventions.md` for files, folders, symbols, schema names,
  and analytics events.

## UI Rules

- The UI should feel like a modern guided presentation tool, not a dense admin
  dashboard or technical control booth.
- The primary path should be search, click, present.
- The live output preview should be clear and easy to find, but not at the cost
  of overwhelming newcomers.
- Avoid nested cards.
- Use cards only for repeated selectable items or true panels.
- Keep controls compact and predictable.
- Put advanced controls in menus, drawers, command palettes, or advanced
  settings when they are not needed for the main flow.
- Do not describe how to use the app inside the app unless the operator needs
  the text in the moment.
- Add screenshots for meaningful UI changes, and make them visible in the PR
  body for design-changing work. Do not commit routine review screenshots to
  the repo.

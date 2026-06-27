# Renderer Contract

The renderer contract protects live output.

## Pipeline

```text
ContentItem
  -> PresentationFrame
  -> OutputLook
  -> OutputChannel
```

## ContentItem

A content item contains:

- kind
- title
- segments
- optional announcement timer metadata
- source citation
- tags
- moderation state

Segments carry:

- role
- text
- language
- direction
- optional style

## Render Blocks

Render blocks are output-ready units:

- arabicLine
- translationLine
- transliterationLine
- instruction
- chorusLine
- announcementText
- countdownTimer
- metadata
- sourceCitation

Countdown timer blocks are active timer output units. Saved timer drafts store a
manual duration spec, while active timer blocks carry `startedAt`, `endsAt`, and
duration so previews, output windows, and future follow-room snapshots can derive
the same remaining time.

Future blocks may include background, image, audio cue, or speaker note, but
live output must stay text-first.

## Output Looks

Required output looks:

- full
- presenter-left
- lower-third
- lower-third-left
- transparent-key
- alert-banner

Lower third is a core layout and must stay first-class.

Layer alignment and camera/PiP-safe text placement are not new output looks.
They are per-layer placement concerns inside a selected output look.
Compatibility output looks may remain renderable even when the main operator
layout picker only shows the distinct layout families.

## Text Fitting

Modes:

- fixed: operator controls size; overflow must be visible to the operator
- bounded-autofit: renderer can reduce text within safe min/max limits

The operator should be able to turn auto-resize on when content is too large.

Rules:

- never silently clip live text
- never overlap Arabic and translation lines
- keep safe areas for livestream lower thirds
- keep camera-safe layer placement from silently clipping live text
- no viewport-width font scaling as the only sizing rule

## Loading

Prepared live output must not show loading states. If content is not ready, the
controller should prevent sending it live or keep the previous output.

## Tests

Every output look needs:

- render contract test
- screenshot test once browser tooling exists
- long-text case
- mixed Arabic/translation case
- transparent background behavior where applicable

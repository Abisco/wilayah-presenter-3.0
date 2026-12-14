# Text Fit by Maximum Size

Implements #202 (closes #180) with the model decided in #199. Supersedes
`phase-7-2-text-fit-intent.md`.

## Data Shape

- Display settings keep one global pair, `arabicMaxFontSize` and
  `translationMaxFontSize`, in px from 14 to 120. Saved `arabicFontSize` and
  `translationFontSize` carry over. The text amount, balance, auto toggles and
  floor settings are removed.
- `TextFitElement { maxPx, floorPx }` describes one rendered text line. The floor
  is fixed at 12px (`textFitFloorPx`).
- `TextFitResult` is `scaled` (one factor shrinks every line, each clamped at its
  floor), `below_floor` (every line at one px under the floor) or `overflow`
  (nothing fits, even at 8px). `below_floor` and `overflow` show on the preview.
- The output and the preview measure their own rendered frame and binary-search
  the largest result whose text stays inside the panel and the frame.

## Slices

1. Engine and invariant tests. Evidence: tests over 2:282, 1:1 and the longest
   Dua Kumayl line at 640x360, 1024x576, 1280x720, 1920x1080 and 3840x2160, in both,
   Arabic-only and English-only modes.
2. Measured fit in output and preview, max-size steppers, saved-settings
   migration, preview warning. Evidence: browser sweep before and after,
   screenshots.
3. Alt+Q/W/E/R as in v2 (Arabic +2/-2, English +2/-2) and help-menu copy.
4. The preview lays out on a canvas the size the `/output` window last
   reported, so preview and output measure the same layout. Evidence: browser
   check of preview and output at 1280x720, 1920x1080 and 2560x1440.

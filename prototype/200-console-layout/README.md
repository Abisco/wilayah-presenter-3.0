# #200 console layout prototype (throwaway, never merges)

Run: `pnpm dev`, then open `http://localhost:5173/prototype/console` (dev builds only).

| Param                                            | Values                  |
| ------------------------------------------------ | ----------------------- |
| `variant`                                        | `c` final candidate (default), `b` grouped by content type, `a` v2-familiar |
| `monitors`                                       | `single` (output region on this page, crop it in OBS), `dual` (console only, output on monitor 2) |
| `res`                                            | `1080`, `720`, `768` (output resolution, for the #217 warning) |
| `theme`                                          | `light`, `dark`         |
| `at`                                             | start slide, e.g. `quran:2.281`, `dua:kumayl.2` |

Switch variants with the bottom bar or `Shift+←/→`. Code: `apps/web/src/areas/prototype-console/`.
Fixtures are real corpus text (10 surahs, 8 Kafi hadith, 24 lines each of Kumayl and Ashura) plus four
invented announcements, built by `prototype/200-console-layout/build-fixtures.ts`. Nothing touches
`/output`, a session, storage or any provider.

The output is a look-alike (`mock-output.tsx`), not the real renderer. Auto-fit is a simple
shrink-until-it-fits loop with a 12px floor so the #217 warning can be judged.

## Layouts

**C, final candidate (v6).** B restructured after the first review ("A is too busy, B is better, but
tabs should only be on the left panel, and there are alignment issues"):
- Content-type tabs live inside the Library panel and only change what it lists. Browse state is
  local to the panel, so switching tab never changes the selection or what is on air. Selecting from
  outside the panel (queue click) makes the panel follow.
- Three columns share one top edge and one bottom edge. Centre column order is fixed: status row
  (On air | Selected), stage, action row (Previous, Blank, Present, Next), then a fixed slot that
  holds the idle caption or the #217 warning. The stage's top never moves, in either monitor mode.
- Present is always in the same place. It is green only while the selection differs from what is on air.
- Previous/Next show the neighbouring slide's text. The on-air slide gets a dot in the list.
- Search is scoped to the active tab and replaces the list instead of a clipped dropdown. This also
  fixes the "hadith search returns Quran verses" finding.
- Shortcuts are one full-width strip. Tab labels are shortened (Duas, Notices) to fit 4 across.

**A, v2-familiar.** Settings, Select, Playlist and Keyboard shortcuts are always visible in a left
column. Previous/Next cards show the neighbouring verses. The output sits on the right. Content type
is a "Source" dropdown inside Select.

**B, grouped by content type.** Quran / Hadith / Duas and ziyarat / Announcements are tabs across
the top (keys `1`-`4`). The left pane is a lookup that suits the type (surah and verse list, hadith
search, lines list, announcement entry). Display controls and the queue stay visible on the right.
Shortcuts are one footer line.

## Shared behaviour (so layouts differ in structure only)

- Selecting (list click, dropdown, search, type tab) previews only. Next/Previous present at once
  once something is on air (v2 behaviour). `Enter` presents the selection. `B` blanks.
- Dual monitor: console previews the selection, monitor 2 shows what is live (thumbnail with a
  caption). Single monitor: the output region is on the page, outlined for the OBS crop, with an
  "On air" bar that shows "Selected, not on air" and a Present button when they differ.
- `Alt+Q/W` Arabic and `Alt+E/R` English change size by 2px, as in v2.

## Verdict

This is design judgement from the v2 comparison on #191 and from driving the prototype. No operator
has used it. #201 (the JCC session) is the real test, and nothing here replaces it.

**Take B's structure and keep A's always-visible controls and neighbour previews.**

1. **Content-type tabs win for anything that is not a bare Quran reference.** In A, reaching a dua
   line is Source dropdown, then item dropdown, then slide dropdown. In B it is `3`, then a list of
   lines with their text visible. Quran jump (`2:255`) is equally fast in both. B also gave each
   type its own lookup for free (announcement entry, hadith search), which A has nowhere to put.
2. **Visible slide lists beat the verse dropdown** for mid-majlis random access: operators see the
   text they are jumping to. Keep v2's explicit px dropdowns and `Alt+Q/W/E/R`, which both layouts
   have.
3. **A's "everything on one screen" does not fit a laptop.** At 1440x900 the always-on shortcuts
   panel is clipped and the column scrolls. B's one-line shortcut footer carried the same
   information in about 20px. Cut the shortcuts panel to a strip and A's promise holds.
4. **Keep A's Previous/Next neighbour cards.** They show the neighbouring text, which B's plain
   buttons do not. B's right-hand Display panel is a good size (layout, background, two sizes,
   language toggles). Line spacing was left out of B; ask in #201 whether anyone touches it.
5. **One layout for both monitor setups.** Single and dual differ only in the centre: a dashed
   on-page output region, or a preview plus a live thumbnail. They do not need two consoles.

### Rules this prototype surfaced (these matter more than the layout choice)

- **The output region must never move or resize.** The OBS crop is fixed. Two things moved it in
  this prototype: a warning banner that appeared above it, and flexbox squashing a 4:3 region on a
  short window (a silent-clipping hazard). Both are fixed here by a reserved warning slot and
  `shrink-0`. The region's top edge is measured identical with and without a pending selection in
  both variants at 1440x900.
- **Selecting must never change what is on air.** My first model let any selection move live
  output while something was on air, which is wrong and not how v2 behaves. Selection previews,
  Next/Previous present, `Enter` presents the selection. Single monitor needs a visible "Selected,
  not on air" state or an operator cannot tell their pick has not shipped.
- **#217's warning fits a reserved slot** with the two one-click actions. At 1280x720, 2:282 fits at
  14px Arabic and 9px English, and at 1024x768 at 12px and 8px. It is readable but obvious.
- **Dark theme** reads clearly in both layouts (shot included). No contrast problem seen at a glance.
  A proper dim-hall audit is still open on #191.

### Open questions for the maintainer

1. Should Next/Previous present immediately once on air (v2, assumed here) or move the selection
   and wait for `Enter`? This is the live-safety call and the biggest thing to confirm with JCC.
2. Where does the queue/playlist live: right column (B), left (A), or a collapsible strip?
3. Does anyone use line spacing, font style or the Full-Left and ASL layouts? v2 has them. B drops
   spacing.
4. Raise the 46/30px default maximums? At 1080p the lower-third text looks small next to the band.
5. At 4:3 outputs the preview is tall enough to push the live thumbnail below the fold at 900px
   height. Do any mosques run 4:3?

### Not verified

Real two-display window placement. Real OBS cropping. Touch and phone widths. Screen readers.
Anyone but me using it.

## Screenshots

`screenshots/`: `a-*` and `b-*` are the layouts. `-single-` and `-dual-` are monitor modes, `1440x900`
and `1920x1080` are viewport sizes. `*-217-*` show the long-verse warning, `b-hadith`, `b-dua`,
`b-announcement` show each content type, `*-dark-*` the dark theme, `*-selected-not-on-air` the
pending state. `v2-home-1440x900.png` is wilayahpresenter.com for comparison and `real-console.png` is
the current v3 console.

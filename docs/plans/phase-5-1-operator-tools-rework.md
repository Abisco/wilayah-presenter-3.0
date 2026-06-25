# Phase 5.1: Operator Tools Rework

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-22

## Goal

Reshape the operator page so the live workflow stays obvious while Phase 5 adds
recitation-building power. The primary screen should keep search, current
context, and preview stable, then place secondary tools in a contained
scrollable area instead of growing the existing tabbed session panel.

This plan supersedes the earlier Phase 5 assumption that noha/marshiya work
belongs under a broad `Create` tab. `Create` was useful as a temporary grouping,
but it has become too wide: announcements, nohas, display options, playlists,
and future event preparation all want different mental models.

## Problem Frame

The current operator surface is improving, but the tabbed session area is
starting to hide important state and concentrate too many unrelated tasks in one
place. It also creates a naming problem: `Create` covers quick announcements and
recitation decks, even though operators think of those as different jobs.

The risk is that every new feature adds another tab or sub-tab until the app
feels like the old control booth again. The next layout should make the core
majlis flow faster without forcing us to rewrite the UI again when Programs,
cloud libraries, and richer recitation tooling arrive.

## Requirements

### Primary Workflow

- R1. Keep search as the top-left primary action on desktop so a volunteer can
  find Quran, dua, hadith, recitation, or announcement content quickly.
- R2. Keep previous, live, and next context directly below search so the
  operator always knows what the arrows will do.
- R3. Keep the preview as the dominant right-side surface on desktop and prevent
  tools from blocking it.
- R4. Preserve the visible Browse/Playlist mode control near the `Present`
  action because mode affects live navigation.

### Tool Organization

- R5. Replace the broad `Context | Playlist | Display | Create` tab group with a
  contained tools panel below the context list.
- R6. Order tools as Playlist, Display, Recitations, then Announcements.
- R7. Treat noha, marshiya, matam, and qasida as Recitations, not as generic
  created content.
- R8. Treat quick text, parking alerts, notes, and saved announcement templates
  as Announcements.
- R9. Provide a compact section index for the tools panel so operators can jump
  between sections without scanning a long form.

### Responsive Behavior

- R10. On mobile, the preview must remain a stable anchor and open panels must
  not cover it.
- R11. Foldable/tablet landscape should be eligible for a compact desktop-like
  layout instead of the phone controller layout.
- R12. The tools panel may become accordion-like on mobile, but search and
  context must remain reachable without losing preview awareness.

### Validation

- R13. Add or update mock-run coverage for the new operator layout before
  calling the phase complete.
- R14. Screenshot review must include desktop, narrow desktop, phone portrait,
  foldable/tablet portrait, and foldable/tablet landscape.
- R15. Validate Quran, dua/ziyarat, hadith, quick announcement, and recitation
  content through the same operator layout.

## Key Technical Decisions

- **Use a persistent left workflow column:** Search and context stay in one
  predictable place. This keeps the operator's eyes near the live preview while
  still making search fast.
- **Move secondary work into a tools panel:** Playlist, Display, Recitations,
  and Announcements are important, but they should not compete with search,
  context, preview, and `Present` for first-screen hierarchy.
- **Demote `Create` as a product concept:** `Create` was too generic. Operators
  need task names that match mosque jobs: Recitations for noha/marshiya/matam
  and Announcements for parking, room, and lecture-note text.
- **Use section navigation instead of nested tabs:** A tools panel with section
  anchors gives us room for future additions without adding another tab layer.
  The first implementation can use a compact rail or sticky section buttons.
- **Keep implementation local-first:** This is a layout and information
  architecture change. It should not introduce backend, auth, or data model
  changes.
- **Treat mobile as a controller:** Mobile does not need to expose every desktop
  affordance at once. It needs preview confidence, search, context, present,
  next/previous, and quick access to the active tools.

## Proposed Layout

```mermaid
flowchart TB
  subgraph "Operator Page"
    Header["Header: active title, Browse/Playlist, Present"]
    subgraph Left["Left Column"]
      Search["Search"]
      Context["Previous / Live / Next"]
      Tools["Scrollable Tools Panel"]
      Rail["Section Index"]
    end
    subgraph Right["Preview Column"]
      Preview["Live Preview"]
      PreviewControls["Preview controls"]
    end
  end

  Header --> Left
  Header --> Right
  Search --> Context
  Context --> Tools
  Rail --> Tools
  Tools --> Playlist["Playlist Section"]
  Tools --> Display["Display Section"]
  Tools --> Recitations["Recitations Section"]
  Tools --> Announcements["Announcements Section"]
```

## Section Responsibilities

### Playlist

The Playlist section owns mixed-source queue editing, current playlist item
state, add/remove/reorder controls, and playlist save/load actions when those
exist. It should not own source-browse previous/next behavior.

### Display

The Display section owns layout, visual style, visible text layers, box color,
opacity, text colors, text fit, line spacing, and advanced typography controls.
Common controls should stay compact; detailed tuning should use progressive
disclosure.

### Recitations

The Recitations section owns noha, marshiya, matam, and qasida workflows:
structured input, sample loading, saved sets, chorus handling, slide grouping,
tags, and presentation of saved sets. This is where the Phase 5 deck builder
should move.

### Announcements

The Announcements section owns quick text, alerts, lecture notes, saved quick
starts, title/type/text editing, update/delete for user-owned saved items, and
copy-from built-in defaults. It appears last because it is important but not the
main religious-content workflow.

## Scope Boundaries

### In Scope

- desktop information architecture change
- mobile and foldable layout rules for the same structure
- moving the existing quick text and recitation builder surfaces into the new
  section model
- reducing duplicate controls made unnecessary by the new structure
- screenshot and mock-run updates
- docs updates that align Phase 5 with the new operator shape

### Deferred To Follow-Up Work

- custom dropdown/listbox primitive for all selects
- Program/Event model implementation
- backend persistence, auth, and cloud libraries
- direct manipulation slide layout editor
- PPTX or image export
- remote phone-to-output pairing, now routed to the Phase 7.5 follow-room plan
- platform-admin template editor

### Outside This Product's Identity

- replacing OBS, ATEM, or livestream switching
- becoming a full PowerPoint clone
- adding AI-generated religious text directly to live output

## Implementation Units

### U1. Plan And Existing Guidance Alignment

- **Goal:** Check in this plan and align the existing master and Phase 5 docs so
  agents stop building toward a broad `Create` tab.
- **Requirements:** R5, R6, R7, R8
- **Dependencies:** none
- **Files:** `docs/plans/phase-5-1-operator-tools-rework.md`,
  `docs/plans/README.md`, `docs/master-plan.md`,
  `docs/plans/phase-5-deck-builder.md`
- **Approach:** Keep the change docs-only and make the new operator shape the
  source of truth before implementation starts.
- **Test scenarios:** Test expectation: none -- docs-only planning change.
- **Verification:** Plan is reviewed and the docs no longer direct agents to
  add more UI under a generic `Create` tab.

### U2. Desktop Operator Shell Reflow

- **Goal:** Reflow the desktop operator page into search, context, tools, and
  preview regions without changing domain behavior.
- **Requirements:** R1, R2, R3, R4, R5
- **Dependencies:** U1
- **Files:** `apps/web/src/areas/presenter/components/**`,
  `apps/web/src/areas/presenter/presenter-app.tsx`, existing presenter tests
- **Approach:** Preserve existing state/services. Change layout composition and
  control placement only.
- **Test scenarios:** Render the operator with default Quran content and confirm
  search, context, tools, preview, Browse/Playlist, and `Present` are all
  visible at the booth viewport.
- **Verification:** Desktop screenshot shows no page-level scroll and no tool
  panel covering the preview.

### U3. Tools Panel And Section Index

- **Goal:** Introduce the contained tools panel and section index with Playlist,
  Display, Recitations, and Announcements sections.
- **Requirements:** R5, R6, R9
- **Dependencies:** U2
- **Files:** `apps/web/src/areas/presenter/components/**`,
  `apps/web/src/areas/presenter/components/*.test.tsx`
- **Approach:** Use a small local composition first. Promote to shared UI only
  after a second page needs the same pattern.
- **Test scenarios:** Click each section index item and confirm the intended
  section is brought into view without changing live content.
- **Verification:** Desktop and narrow screenshots show the tools panel remains
  bounded to the available left-column height.

### U4. Recitations And Announcements Split

- **Goal:** Move noha/marshiya builder workflows into Recitations and quick text
  workflows into Announcements.
- **Requirements:** R7, R8, R15
- **Dependencies:** U3
- **Files:** `apps/web/src/areas/deck-builder/components/**`,
  `apps/web/src/areas/custom-content/components/**`, related tests
- **Approach:** Keep existing local services and storage. Change labels,
  grouping, and first-screen hierarchy.
- **Test scenarios:** Present a saved recitation slide and a quick announcement
  from their new sections, then return to Browse without losing context.
- **Verification:** Screenshots show Recitations and Announcements are distinct,
  and the quick-text form no longer competes with noha/marshiya controls.

### U5. Mobile And Foldable Controller Pass

- **Goal:** Adapt the new structure for phone portrait, foldable/tablet
  portrait, and foldable/tablet landscape.
- **Requirements:** R10, R11, R12, R14
- **Dependencies:** U3, U4
- **Files:** presenter layout components, responsive styles, mobile mock-run
  scripts or docs
- **Approach:** Keep preview stable first. Put controls below it on phone
  portrait and allow a compact desktop-like split on foldable landscape.
- **Test scenarios:** Open Search, Playlist, Display, Recitations, and
  Announcements on phone portrait and confirm none cover the preview.
- **Verification:** Mobile/foldable screenshot set shows the preview is usable
  and top controls no longer dominate the first viewport.

### U6. Mock Run And Closeout

- **Goal:** Make the new operator layout testable by future agents.
- **Requirements:** R13, R14, R15
- **Dependencies:** U2, U3, U4, U5
- **Files:** mock-run scripts, screenshot docs, phase implementation report if
  used
- **Approach:** Extend existing mock-run patterns instead of creating a separate
  visual test system.
- **Test scenarios:** Run through Quran search, source-browse next/previous,
  mixed playlist, display layout change, recitation set presentation, quick
  announcement presentation, and mobile panel expansion.
- **Verification:** Mock-run output includes screenshot paths and a short report
  that can be used in the PR body.

## Validation

- `pnpm verify`
- existing phase mock runs that still apply
- browser screenshots for desktop operator, narrow desktop, phone portrait,
  foldable/tablet portrait, foldable/tablet landscape, and output lower-third
- manual mock run covering search, context, playlist, display, recitation, and
  announcement flows

## Risks

- The tools panel could become another busy settings drawer if section content
  is not aggressively condensed.
- Moving `Create` may briefly confuse users who tested the previous build.
- Section navigation can feel clever instead of simple if the rail is too
  visually prominent.
- Mobile preview-first layout can leave too little space for editing longer
  noha/marshiya content.

## Review Questions

1. Should the section index be icon-only with tooltips, or should it show text
   labels by default?
   Recommendation: icon-only at desktop widths with labels on hover/focus, and
   text labels in mobile accordion headers.
2. Should Recitations or Display appear first in the tools panel?
   Recommendation: Playlist, Display, Recitations, Announcements. Playlist and
   Display most often affect the current live run.
3. Should the left tools panel keep all sections expanded on desktop?
   Recommendation: keep section headers visible and allow internal scrolling;
   collapse only on mobile or when a section becomes too large.

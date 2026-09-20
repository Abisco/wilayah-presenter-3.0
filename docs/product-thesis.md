# Product Thesis

Wilayah Presenter helps mosque and house-majlis operators quickly find,
prepare, and present contextual religious and operational text so the audience
can follow along. It is a Shia Ithna Ashari presentation companion for live
majaalis, not a replacement for OBS, PowerPoint, or a full media switcher.

Domain vocabulary (Content Item, Queue, Playlist, Program, Workspace, Role,
Follow Room, and related terms) lives in `CONTEXT.md`, not here.

The app must keep the current Wilayah Presenter strengths:

- fast Quran lookup and display
- Quran browsing without requiring a playlist
- lower-third overlays used over livestream video
- full-screen and left-sided presentation layouts
- explicit playlists and keyboard-driven operation
- an output-window experience with operator-page preview/control
- local persistence for a booth computer

It then expands carefully into:

- custom text and announcement templates
- mixed-source playlists across Quran, hadith, dua, ziyarat, noha, matam,
  marshiya, notes, and alerts
- saved mosque and personal libraries
- Shia hadith, dua, and ziyarat source integrations
- reusable background and output templates
- custom display templates with selectable colors per text layer, preserving
  Wilayah Presenter 2 display-template behavior
- future AI-assisted slide breaking, translation assistance, import review,
  layout suggestions, and search expansion
- future context-aware suggestions based on tags, day of week, Islamic date,
  location, and mosque practice
- future audio-based corpus search, like a Shazam-style assistant for Quran,
  duas, ziyarat, hadith, noha, matam, marshiya, and saved local libraries
- future desktop distribution with offline-first behavior

## Product Boundaries

Wilayah Presenter should do:

- Prepare and present textual religious context, announcements, and short
  service-support material.
- Make a live operator faster under pressure.
- Provide clean lower thirds, full slides, transparent-key output, and later
  stage / presenter views if needed.
- Cache prepared content so a live service does not show loading states.
- Share approved libraries across mosques later.

Wilayah Presenter should not do:

- Replace OBS, ATEM control, livestream routing, or video switching.
- Become a full PowerPoint clone.
- Become a general CMS for every mosque need.
- Publish user-submitted religious content without human approval.
- Let AI output go directly live or public.

## Personas

- Booth operator: needs fast search, hotkeys, stable output, and no surprises.
- Content preparer: builds playlists, announcements, noha/marshiya decks, dua
  sections, and translations before a program.
- Mosque workspace admin: invites users, manages templates, approves local
  content, and controls AI budget.
- Platform super admin: approves mosques, manages public publishing, sets AI
  limits, reviews reported content, and can inspect or repair platform corpus
  and public-library data when issues are found.
- House majlis user: can use guest-local or individual mode without needing a
  mosque organization.

## Design Direction

The old app (v2, `wilayahpresenter.com`) was useful but visually busy. Version
3 should feel modern, guided, and low-effort for non-technical mosque
volunteers. It should feel closer to a simple presentation tool than an admin
dashboard or control booth:

- search and click-to-present are the fastest path
- Browse Mode should be the default path; it starts with Quran but eventually
  advances through the currently presented source/work, while playlists remain
  explicit
- the operator page should keep search, current context, and preview as stable
  primary surfaces; growing feature work should live in a contained tools area
  rather than more top-level tabs
- full-screen presentation should be easy to start, like a lightweight
  PowerPoint flow
- lower-third mode remains easy for regular mosque livestream use
- live output preview should stay in sight without requiring page-level scroll,
  but should not make the whole app feel like a technical broadcast console
- on mobile, the preview should stay fixed while search, playlist, and settings
  controls share one scrollable area below it so expanded controls never cover
  the live preview
- advanced settings, hotkeys, source filters, and layout controls should move
  into menus, drawers, command palettes, or visual controls when they are not
  needed immediately
- icons, symbols, segmented controls, and visual layout thumbnails should reduce
  text-heavy settings
- newcomers should see a clean primary workflow before they see power-user
  controls
- playlist, layout, and font power controls should use drawers, command
  surfaces, or compact controls instead of overwhelming the first screen
- noha, marshiya, matam, and qasida preparation should be labeled as
  Recitations; quick text, parking alerts, lecture notes, and saved quick starts
  should be labeled as Announcements
- the UI should have form as well as function: calmer hierarchy, better spacing,
  polished typography, and tasteful mosque-appropriate visual identity
- no decorative UI should compete with the content being presented

Design validation is required for each UI-affecting change:

- desktop screenshot at the main booth viewport
- narrow viewport screenshot for emergency laptop/tablet use
- lower-third screenshot over a busy video-like background
- checklist review for hierarchy, clutter, contrast, text fit, and no overlap
- compare against current v2 failure modes before calling the UI ready
- confirm the UI is modern and approachable, not dense, admin-like, or
  intimidating for first-time volunteers

## Analogous Tools

The closest analogous tools are church presentation systems. They validate that
we should care about service schedules, scripture/song libraries, remote or
stage view, and lower thirds. They also show what we should avoid: building a
giant general media platform before solving mosque-specific speed.

Useful references:

- ProPresenter worship pages emphasize multiple outputs and many Bible
  translations: https://www.renewedvision.com/propresenter and
  https://www.renewedvision.com/industries/worship
- EasyWorship emphasizes lyrics, scripture, sermon slides, schedules, media,
  and Mac/Windows: https://easyworship.com/
- OpenLP is open source and highlights songs, Bible verses, remote control, and
  stage view: https://openlp.org/

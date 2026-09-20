# Wilayah Presenter

A live presentation console for majlis, mosque, and house-majlis programs. Operators find, prepare, and present religious and operational text so an audience following a livestream or projector can read along.

## Content & Presentation

**Content Item**:
A presentable unit of text: a kind, one or more segments, a source citation, tags, and a moderation state. Everything presented live reduces to a Content Item plus an Output Look.
_Avoid_: Slide, Item.

**Segment**:
A piece of text within a Content Item carrying a role (primary, translation, transliteration, chorus, instruction, metadata), language, direction, and optional style. The renderer turns segments into Render Blocks.
_Avoid_: Line, Field.

**Render Block**:
An output-ready unit produced by the renderer pipeline (arabicLine, translationLine, transliterationLine, instruction, chorusLine, announcementText, countdownTimer, metadata, sourceCitation). Render Blocks are what actually reaches the Output Channel; they never carry raw HTML.
_Avoid_: Widget, Element.

**Presentation Frame**:
The intermediate representation between a Content Item and an Output Look in the renderer pipeline: Content Item → Presentation Frame → Output Look → Output Channel. Rendering must be deterministic from a Content Item plus an Output Look.

**Output Look**:
The framing/layout choice applied when a Content Item goes live: `full`, `presenter-left`, `lower-third`, `lower-third-left`, `transparent-key`, `alert-banner`. A small, fixed set — distinct from a Display Template, which controls colors/fonts/placement within a look.
_Avoid_: Layout, Mode (Output Mode is used informally in code for the same thing).

**Output Channel**:
Where a rendered Presentation Frame is delivered: the local `/output` window, or a Follow Room audience view.

**Display Template**:
A user-facing saved visual style choice. A **Template Family** is the named choice an operator picks (e.g. "Ashura Night"); a **Template Variant** is the layout-specific rendering recipe within a family, defining layer styles (color, panel background, font scale, visibility, line height, alignment, camera-safe placement) for each Segment role. Built-in families/variants cannot be edited in place; saving changes creates a user-owned copy.
_Avoid_: Theme (see Theme Preset, which is a narrower, reusable palette a template can reference), Style.

**Theme Preset**:
A reusable visual mood kit: palette, background style or asset reference, accent colors, and occasion tags. A Display Template may reference a Theme Preset but does not duplicate its data; the same Theme Preset can back multiple templates.

**Moderation State**:
Governs content visibility: `draft`, `private`, `review_pending`, `approved_public`, `rejected`, `archived`. Imported religious content must carry a source citation and pass through `review_pending` before `approved_public`.

## Preparation & Organization

**Queue**:
The live, active sequence of entries currently being presented from. Unsaved by default (fast, local-first, good for emergency use); becomes a Playlist once explicitly saved.
_Avoid_: Playlist (a Playlist is a saved Queue, not the live queue itself), Live Set.

**Playlist**:
A saved Queue: personal (saved to a user's library), workspace (shared with a mosque), or a published content set (public/reusable only after moderation approval). A Playlist can hold entries across any content kind — Quran, hadith, dua, ziyarat, custom text, announcements, alerts, Recitation slides — never Quran-only.
_Avoid_: Deck (a Deck/Recitation is prepared content that can be added *to* a playlist, not the playlist itself), Set.

**Program**:
A prepared majlis/service container, such as a named ladies majlis, an Ashura program, or a Thursday night amaal. Holds named **Program Sections** (Announcements, Nohas, Marsiyas, Quran, Lecture Notes, Du'a/Ziyarat) that organize prepared content ahead of time. A Program is preparation structure; the Queue is the live presentation. Use `Program` as the domain name even where the UI says Event or Majlis.
_Avoid_: Event (overloaded by analytics/audit/calendar integrations), Majlis, Service.

**Recitations**:
The operator-facing label for noha/marshiya/matam/qasida preparation content (structured slides with choruses, transliteration, translation, per-line emphasis). Built via the deck builder.
_Avoid_: Deck (implementation term), Poetry.

**Announcements**:
The operator-facing label for quick text, parking/logistics alerts, lecture notes, and saved quick-start templates — as distinct from Recitations.

**Corpus**:
The reusable Shia source layer (Quran, hadith, dua, ziyarat, and future noha/matam/marshiya sets) accessed through source-agnostic repository/service contracts rather than source-specific UI calls. Wilayah Presenter is the first consumer of the Corpus; it is API-shaped even before a public API exists.

**Browse Mode**:
Default operator navigation: advances sequentially through the current source (Quran verses, a Ziyarat's passages, a hadith chapter) without requiring a prepared Queue. Distinct from **Playlist Mode**, where next/previous moves through an explicit, prepared Queue/Playlist instead.

## Access & Sharing

**Workspace**:
A mosque or group organization: shared library, users, roles, templates, and workspace-level settings. The real-world referent is a mosque; the domain term is Workspace.
_Avoid_: Organization, Mosque (mosque is what a Workspace usually represents, not the term to use in code/schema).

**Role**:
`platform_super_admin` (global platform owner), `workspace_admin` (mosque-level admin), `workspace_editor` (creates/prepares workspace content), `workspace_viewer` (views/uses workspace content), `personal_owner` (owns personal content). A single user can hold multiple roles across workspaces plus a personal library.

**Follow Room**:
A short-lived, room-coded session that lets attendees follow the live presentation from their own device, optionally browsing nearby/prepared items when the operator allows it. Follow Rooms expose audience-visible room snapshots, never raw operator state.
_Avoid_: Session (ambiguous), Room (alone).

# Phase 5.4: Salaat Countdown Helper

Status: planned
Owner scope: personal open-source project
Date: 2026-06-26

## Goal

Add a provider-backed `Countdown to Salaat` helper inside the existing
Announcements timer workflow. An operator can choose a mosque/location, review
the available prayer times for the day, click one timing, and get a manual timer
draft that can be presented or added to the playlist through the existing
operator-controlled actions.

## Problem Frame

Phase 5.3 made countdown timers manual on purpose. A real operator now wants the
common mosque use case: show the day timings and prepare a countdown to the next
salaat without typing the duration by hand. This should improve setup speed
without letting an external provider write directly to live output.

The Nojumi sample endpoint returned day rows with `fajr`, `sunrise`, `dhuhr`,
`sunset`, `maghreb`, `midnight`, and `astronomicalMidnight` for the tested
location. It did not return Asr or Isha in that response, so the app must show
provider-returned timings and avoid inventing missing salaat names.

## Requirements

### Provider And Location

- R1. The app fetches prayer times through an application/server adapter, not
  directly from React UI components.
- R2. Nojumi is the first provider, with its key held in server-only
  configuration.
- R3. The operator can enter latitude and longitude manually or explicitly ask
  the browser for current location.
- R4. The first version can remember the last local prayer-time location on the
  device, but it must not create workspace-wide mosque settings.
- R5. Provider errors, missing configuration, denied geolocation, and malformed
  coordinates show recoverable operator UI states.

### Daily Timings

- R6. The UI shows every timing returned by the provider for the selected day,
  with human labels and local clock times.
- R7. The UI marks timings as upcoming, current candidate, or past based on the
  provider location time.
- R8. Missing salaat entries remain missing; the UI must not synthesize Asr,
  Isha, or iqama times from unrelated fields.
- R9. Day-boundary times such as midnight are parsed against the provider date
  and offset rather than the operator device timezone alone.

### Timer Drafting And Live Output

- R10. Clicking an upcoming timing fills the existing manual timer draft with
  label, duration, and supporting text.
- R11. A salaat-derived draft still requires the operator to click `Present` or
  `Add to playlist`; fetching or selecting a timing never sends content live.
- R12. Saved timer quick starts should not store a computed day-specific
  countdown unless the operator deliberately converts it into an ordinary manual
  timer.
- R13. Existing manual timer, static announcement, playlist, and live-output
  behavior remain unchanged.
- R14. The browser reuses prayer times it already loaded for the same exact
  latitude, longitude, and date before it calls the same-origin API again.
- R15. On a cache miss, the browser may prefetch a bounded future range so
  repeated same-location lookups do not spend one provider request per day.

## Key Technical Decisions

- Decision: Treat salaat support as a timer prefill helper, not a new live
  render block.
  Why: the current manual timer lifecycle already starts countdowns at present
  time and protects queued timers from expiring early.
  Tradeoff: salaat-specific provenance lives in operator UI and draft state, not
  in the output renderer.
  Consequence: `countdownTimer` rendering remains provider-agnostic.
  Revisit trigger: if mosque schedules need recurring, server-authoritative, or
  workspace-shared countdowns.

- Decision: Put Nojumi behind a server-side adapter and app-owned response
  model.
  Why: provider keys should stay server-side, provider payloads use their own
  casing, and the current response shape may not match future providers.
  Tradeoff: local development needs one extra same-origin function path or
  mocked adapter.
  Consequence: React components call an app service that returns normalized
  prayer-time entries.
  Revisit trigger: if a public no-key provider is chosen and CORS/key hygiene is
  no longer a concern.

- Decision: Start with explicit location entry and click-to-use browser
  geolocation.
  Why: volunteers should not see a permission prompt or location side effect
  just because they opened Announcements.
  Tradeoff: the first-use flow has one extra step.
  Consequence: location persistence stays device-local until workspace mosque
  settings are designed.
  Revisit trigger: when workspace calendar/settings work defines canonical
  mosque locations.

- Decision: Show provider-returned salaat fields only.
  Why: Nojumi's tested response did not include every commonly expected namaaz
  timing, and religious/service timings should not be inferred casually.
  Tradeoff: some mosques may see fewer rows than they expect from the first
  provider.
  Consequence: adding Asr, Isha, or iqama support requires a provider response
  that explicitly supplies those fields or a user-maintained schedule source.
  Revisit trigger: when a richer provider or mosque-owned schedule import is
  available.

- Decision: Block stale saved quick starts for provider-derived countdowns.
  Why: a duration computed at 4:25 PM for today's Maghreb is wrong tomorrow and
  wrong later the same day.
  Tradeoff: the save path needs to distinguish provider-prefilled drafts from
  ordinary manual timer drafts.
  Consequence: operators can present/add provider-derived drafts, but saving
  should either save the location preset or require conversion to a manual
  timer.
  Revisit trigger: if saved salaat schedule presets become first-class.

- Decision: Cache normalized prayer-time days in browser `localStorage`, keyed
  by exact normalized latitude and longitude.
  Why: prayer times for the same coordinate/date are stable enough for repeat
  operator lookups, and browser cache hits protect the server-side Nojumi key
  from needless repeated calls.
  Tradeoff: the cache is per device and can go stale if the provider corrects a
  timetable after the first lookup.
  Consequence: the app reads from cache first, then fetches a bounded range and
  writes normalized app-owned days back to cache.
  Revisit trigger: if mosque-owned schedules or workspace location settings
  become authoritative.

- Decision: Prefetch 183 days from the requested date on browser cache misses.
  Why: this covers roughly six months while keeping `localStorage` usage small
  and avoiding an accidental year-long payload for every operator.
  Tradeoff: the first miss fetches more data than the single day the UI needs.
  Consequence: repeated loads for today's location and nearby future dates can
  stay local, but the API still caps range requests server-side.
  Revisit trigger: if provider billing counts range size rather than requests or
  operators need annual calendar export.

## High-Level Technical Design

```mermaid
flowchart TB
  Location["Operator location: preset, manual lat/lng, or explicit geolocation"]
  UiService["Prayer-time app service"]
  Function["Same-origin prayer-time function"]
  Provider["Nojumi provider API"]
  Normalize["Normalized PrayerTimeDay"]
  Picker["Countdown to Salaat picker"]
  Draft["Manual timer draft"]
  Present["Present or add to playlist"]
  Live["Existing timer live snapshot and output"]

  Location --> UiService
  UiService --> Function
  Function --> Provider
  Provider --> Function
  Function --> Normalize
  Normalize --> Picker
  Picker --> Draft
  Draft --> Present
  Present --> Live
```

Provider data stops at the picker and draft boundary. The live output receives
the same active manual countdown payload it already understands.

## Scope Boundaries

### In Scope

- Nojumi-backed daily prayer-time lookup.
- Manual latitude/longitude entry.
- Explicit browser geolocation action.
- Local device memory for the last used prayer-time location.
- Local device cache for normalized prayer-time days by exact coordinate/date.
- Bounded same-origin range lookup for salaat cache prefill.
- Daily timing picker inside Announcements timer mode.
- Prefill into existing manual timer fields.
- Tests for provider parsing, date math, UI states, and existing timer
  regression paths.
- Screenshot validation for desktop, narrow operator, alert-banner countdown,
  and lower-third countdown.

### Deferred To Follow-Up Work

- Workspace-level mosque location and calendar settings.
- Multiple saved mosque profiles.
- Iqama times, offset rules, manual schedule overrides, or recurring mosque
  calendars.
- Provider comparison or automatic provider fallback.
- Automatically selecting tomorrow's timing after today's timing has passed.
- Automatic presentation at salaat time.
- Remote follow-room clock synchronization.

### Outside This Product's Identity

- Letting a provider or AI publish religious/service text directly to live
  output.
- Replacing a mosque's official timetable, fiqh calculation policy, or calendar
  authority.

## Inputs Needed From User

- Confirm the visible wording: `Salaat`, `Namaaz`, or `Prayer times`.
- Confirm whether the first built-in location should be the Nojumi sample mosque
  location from the request.
- Provide or configure the Nojumi API key as a server-only environment variable
  before provider-backed smoke testing.
- Confirm whether saved location memory should be device-local only for this
  phase.

## Success Criteria

- An operator can load today's available timings for a mosque/location without
  exposing the provider key to browser code.
- An operator can click an upcoming timing and receive a timer draft in under a
  few seconds.
- Provider-returned times are displayed without inventing missing salaat names.
- Past timings cannot create a misleading negative or zero countdown.
- Provider failures do not affect current live output.
- Existing manual countdown behavior still starts only when presented or when a
  queued item becomes selected.
- UI screenshots show no clipped timing rows, controls, labels, countdown
  digits, or supporting text.

## Work Atoms

### Atom 1: Phase Plan

Goal: check in this plan and link it from the phase index.

Parent branch: `main`

Files likely touched:

- `docs/plans/phase-5-4-salaat-countdown.md`
- `docs/plans/README.md`

Tests: not applicable.

Validation: docs diff review.

Provider/user setup: none.

Review risks: accidentally deciding implementation details that belong in the
provider adapter or UI PRs.

### Atom 2: Provider Contract And Server Adapter

Goal: add the server-side prayer-time contract, Nojumi adapter, and setup docs.

Parent branch: `codex/salaat-countdown-plan`

Files likely touched:

- `functions/_shared/prayer-times.ts`
- `functions/_shared/prayer-times.test.ts`
- `functions/api/prayer-times.ts`
- `functions/api/prayer-times.test.ts`
- `apps/web/.env.example`
- `docs/provider-setup.md`
- `docs/architecture.md`

Approach: create app-owned types such as a prayer-time day and timing entry,
parse the Nojumi payload into those types, and expose a same-origin function
that accepts date plus coordinates. Keep the Nojumi key in server-only
configuration and return clear errors for missing env, bad coordinates, provider
failure, and unsupported payload shapes.

Tests:

- missing provider key returns a configuration error without calling Nojumi
- invalid latitude/longitude returns a validation error
- sample Nojumi payload maps expected fields into normalized timing entries
- missing Asr/Isha fields are omitted instead of synthesized
- malformed provider JSON returns a recoverable adapter error
- provider HTTP failure returns a recoverable adapter error
- response does not echo the API key

Validation: function tests pass and setup docs describe the server-only
environment variable.

Provider/user setup: `NOJUMI_PRAYER_TIMES_KEY` in local and Cloudflare Pages
runtime environments.

Review risks: leaking provider-specific casing into UI models or adding a
browser-visible key.

### Atom 3: Salaat Countdown Draft Service

Goal: add app-side service logic that turns normalized prayer times into safe
timer draft updates.

Parent branch: `codex/salaat-countdown-provider`

Files likely touched:

- `apps/web/src/areas/custom-content/services/salaat-countdown.ts`
- `apps/web/src/areas/custom-content/services/salaat-countdown.test.ts`
- `apps/web/src/areas/custom-content/services/index.ts`
- `apps/web/src/lib/browser-storage.ts` if a small local storage helper is
  needed

Approach: keep provider fetching, provider-local date parsing, upcoming/past
classification, and timer-draft construction outside the React component. Use
exact remaining seconds for the draft while allowing the current timer fields to
display rounded-up minutes.

Tests:

- upcoming Maghreb creates label `Maghreb in:`, positive duration, and
  supporting text with the target clock time
- past timings are marked unavailable for countdown
- current candidate is the next upcoming returned timing
- provider-local date plus GMT offset is used instead of the device timezone
  alone
- midnight-like timings are parsed against the provider day safely
- duration over the existing 12-hour cap is rejected or marked unavailable
- local location storage writes and restores valid coordinates only
- malformed stored location data is ignored

Validation: service tests cover happy path, date edge cases, and bad stored
state.

Provider/user setup: none beyond Atom 2.

Review risks: timezone mistakes that make a countdown too short, too long, or
negative.

### Atom 4: Announcements Timer UI

Goal: add the `Countdown to Salaat` picker to the existing Announcements timer
mode.

Parent branch: `codex/salaat-countdown-draft-service`

Files likely touched:

- `apps/web/src/areas/custom-content/components/custom-content-panel.tsx`
- `apps/web/src/areas/custom-content/components/custom-content-panel.test.tsx`
- `apps/web/src/areas/custom-content/services/custom-content-library.ts`
- `apps/web/src/areas/custom-content/services/custom-content-library.test.ts`
- `packages/ui/src/components/*` only if repeated UI primitives emerge

Approach: place the salaat helper behind a compact, progressively disclosed
control in timer mode. Include manual coordinate fields, an explicit geolocation
button, a fetch/status state, and a timing list where available upcoming rows
can fill the timer draft. Disable or explain saving when the current draft is
provider-derived and day-specific.

Tests:

- timer mode renders the salaat helper without affecting static announcement
  mode
- manual coordinates can request timings through the injected service
- denied geolocation shows a recoverable status
- provider loading/error states stay inside operator UI and never enter live
  output content
- clicking an upcoming timing fills label, duration, supporting text, and alert
  output look
- clicking a past timing does not fill an invalid countdown
- save quick start is blocked or requires conversion for provider-derived
  drafts
- existing static announcement and manual timer validation still pass

Validation: component tests cover the main UI states and existing manual timer
regression cases.

Provider/user setup: browser geolocation permission is optional and
operator-triggered.

Review risks: making the Announcements panel feel crowded or hiding the normal
manual timer path.

### Atom 5: Browser And Visual Validation

Goal: prove the salaat countdown helper works in a browser and does not damage
live output layouts.

Parent branch: `codex/salaat-countdown-ui`

Files likely touched:

- `apps/web/scripts/phase-five-four-salaat-countdown-mock-run.mjs` or a focused
  existing mock-run extension
- `package.json`
- `docs/testing-guide.md`
- `docs/renderer-contract.md` if the timer contract needs a short note

Approach: add or extend a mock run that uses a mocked prayer-time response,
fills a salaat countdown, presents it, adds it to the playlist, and captures
operator and output screenshots. Keep screenshots out of the repo unless they
are deliberate fixtures.

Tests:

- mock run can fill a salaat countdown from a mocked provider response
- present-now path creates an active countdown
- playlist path starts the timer only when selected
- output route does not show loading while provider data is loading in the
  operator UI
- desktop and narrow operator screenshots show no overlapping controls
- alert-banner and lower-third countdown screenshots show readable digits and
  supporting text

Validation: browser mock run produces a JSON report and temporary screenshots
for PR evidence.

Provider/user setup: no live provider key required for mocked browser validation;
one manual smoke can use the configured key after Atom 2 is deployed locally.

Review risks: treating local screenshot paths as review-ready PR evidence.

### Follow-Up Atom: Prayer-Time Browser Cache

Goal: reduce repeated Nojumi-backed lookups for the same coordinate/date.

Parent branch: `main`

Files likely touched:

- `apps/web/src/areas/custom-content/services/salaat-countdown.ts`
- `apps/web/src/areas/custom-content/services/salaat-countdown.test.ts`
- `apps/web/src/areas/custom-content/components/custom-content-panel.tsx`
- `functions/_shared/prayer-times.ts`
- `functions/_shared/prayer-times.test.ts`
- `docs/plans/phase-5-4-salaat-countdown.md`

Approach: read normalized days from device-local storage before fetching. On a
miss, request a capped range from the same-origin API, cache each normalized day
under the exact normalized coordinates, and return the requested day to the
existing countdown picker.

Tests:

- cache hit skips fetch for the same coordinate/date
- cache miss fetches a bounded range and stores returned days
- exact coordinate changes use separate cache entries
- malformed cache entries are ignored
- range API forwards `startdate` and `enddate` to Nojumi
- oversized range requests are rejected before provider fetch

Validation: targeted Vitest coverage for the browser service and Pages Function
adapter.

Provider/user setup: no new setup beyond the existing server-side
`NOJUMI_PRAYER_TIMES_KEY`.

Review risks: caching future days can hide provider corrections until the cache
schema changes or the operator clears browser storage.

## Stack Plan

Use a stack because the provider contract, draft logic, UI, and browser evidence
depend on each other but should stay reviewable.

```text
main
  codex/salaat-countdown-plan
    codex/salaat-countdown-provider
      codex/salaat-countdown-draft-service
        codex/salaat-countdown-ui
          codex/salaat-countdown-validation
```

Before each PR, inspect the stack and ensure the review diff only contains that
atom.

## PR Size Budget

Target per atom:

- files changed: 10 or fewer
- changed lines: 500 or fewer
- screenshot evidence needed: UI and validation atoms only

Atom 4 may approach the file budget if the Announcements panel needs a small
subcomponent split. If it exceeds the target, split the salaat helper UI into a
child atom rather than expanding the same PR.

## Test Plan

Unit:

- provider payload parsing and error mapping
- coordinate validation
- provider-local date/time calculations
- timing classification and timer-draft creation
- local location storage validation
- custom-content validation regression cases

Integration:

- same-origin prayer-time function request/response contract
- Announcements panel calling an injected prayer-time service
- salaat-derived draft flowing through existing content item creation
- playlist selection activating the timer only at live selection time

Browser:

- mocked prayer-time lookup
- manual coordinate entry
- geolocation denied state where practical
- present-now salaat countdown
- add-to-playlist salaat countdown
- output route remains stable while provider lookup is pending

Visual:

- desktop operator timer mode with salaat helper open
- narrow operator timer mode with timing rows
- alert-banner salaat countdown
- lower-third salaat countdown over busy/video-like background

PR body screenshot evidence:

- include rendered screenshots or durable links for Atom 4 and Atom 5 PRs
- do not commit routine screenshot files

Manual:

- verify configured Nojumi key in local or preview runtime
- test one real location lookup
- compare returned timings against the provider response for the same day
- confirm saved quick-start behavior for provider-derived drafts

## Design Checklist

- operator can still identify the live output first
- manual timer path remains obvious
- salaat helper is progressive, not always-expanded clutter
- coordinate and geolocation controls are understandable without long help text
- timing rows show clear state without implying unavailable times exist
- primary action remains Present/Add after a timing is selected
- lower-third remains readable over busy video
- no text overlap, clipped timing labels, or horizontal overflow

## Rollback Plan

Hide the salaat helper behind a feature flag or remove the helper entry point
from timer mode. The existing manual timer contract, saved manual timer drafts,
and live countdown renderer can remain unchanged. Server function code and
provider env can remain unused until the feature is re-enabled.

## Open Questions

1. Should visible UI say `Salaat`, `Namaaz`, or `Prayer times`?
   Recommendation: use `Salaat` for the helper title and provider-neutral
   labels like `Fajr` and `Maghreb` in timing rows.
2. Should the Nojumi sample mosque become a built-in first preset?
   Recommendation: yes for beta, but label it as a local preset and keep manual
   coordinates available.
3. Should passed timings offer tomorrow's countdown automatically?
   Recommendation: defer. Showing only today's upcoming entries avoids surprise
   day jumps in the first version.
4. Should saving a salaat-derived timer save the daily duration?
   Recommendation: no. Save location/preset later; do not save stale countdown
   durations as quick starts.

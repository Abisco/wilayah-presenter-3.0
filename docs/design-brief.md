# Design Brief: Operator Console

This brief says what the operator console should feel like and where design
effort goes. `docs/design-system.md` says how to build UI. This file says what
to build and what to leave alone.

Use it as context for any design work, including work done with design skills.
Generic frontend guidance is written for marketing sites. This product is a tool
that a volunteer runs live, so the rules below override generic advice.

Tracking issue: #191. Parent map: #172. The product thesis that this brief makes
concrete is `docs/product-thesis.md` on `origin/prototype/178-inline-edit-canvas`.
It is not on `main` yet.

## Who uses the console

The operator is a mosque or house-majlis volunteer. They are often non-technical
and often new to the app. They work under time pressure, in a dim hall, usually on
a laptop with a keyboard. A phone or tablet controller is a secondary case.

Two screens exist, and they are two design problems. The audience reads `/output`.
The operator uses the console. The console exists to put the right text on
`/output` without surprises.

## What must not break

Function wins in these cases. Nobody has design discretion over them.

- `/output` is the live surface. It never shows a loading state, clipped text,
  a blank frame, an unexpected layout change, or text nobody approved.
- Redesign work does not change the `/output` look until current-app parity is
  done. The scope of this brief is the console.
- Live controls stay large, labelled, reachable from the keyboard, and in a fixed
  place. These are Present, Return, Next and Previous, layout, language toggles,
  and timers.
- The operator can tell what is live, what is only previewed, and what is
  unsaved. A control that looks live but is not live is a bug. Issue #182 is one.
- A control that does nothing is a bug. Issue #180 covers sliders with dead zones.

## Where form earns its place

- First run and empty states. The first action is obvious: search, then present.
- Preparation areas such as Playlist, Recitations, and Announcements. Group
  related controls, use plain names, and show fewer controls at once.
- Hierarchy and spacing. The preview and the text being presented are the most
  prominent things on screen. Everything else is quiet.
- Identity comes from palette and type, not ornament. Nothing decorative competes
  with the content.

## Decisions

### Laptop first

Decision: design for a laptop with a keyboard first. Check a phone-width layout
after each change, but do not let it drive decisions.

Why: the product thesis centers on a booth computer, and the hotkeys assume a
keyboard.

Tradeoff: touch layouts get less attention until a phone controller is a primary
use case.

### Quiet utility

Decision: the console is calm and plain. Hierarchy, spacing, and clear labels do
the work. The palette is restrained.

Why: the audience's attention belongs on the presented text, and the operator's
attention belongs on the preview. Decoration in the console competes with both.

Tradeoff: less visual personality in the console. Personality is allowed in
first-run and empty states only.

### Guided density

Decision: show about eight controls or fewer on first load. These are search,
preview, Next and Previous, Present, layout, and languages. Text fit, placement,
background, and styling move behind Advanced.

Why: a first-time volunteer should see one clear path before they see power
controls.

Tradeoff: experienced operators need one more click for the Display options they
change often. Revisit if hotkeys or a pinned-controls option do not cover them.

### Sentence-case labels

Decision: drop all-caps labels that repeat the heading below them, such as TOOLS,
PREVIEW, and SLIDE TEXT. Use sentence-case labels. Keep capitals for the wordmark.

Why: the labels add a second line of text without adding information.

Tradeoff: a one-time restyle of every panel header.

### Palette

Decision: keep the cream paper light theme. Audit the dark theme for a dim hall
before changing the light palette. Reduce console accents to the neutrals plus
green. Keep saffron, blue, and red for status only, such as errors and warnings.

Why: a new light palette changes every screen and gives the operator no new
capability. A bright console in a dark hall is the larger risk.

Tradeoff: the cream theme stays, even though some design guidance flags cream as
a common default. Here it is a deliberate choice.

## Rules for design work

1. Show only what a new volunteer needs. Put the rest behind Advanced, a drawer,
   or a visual control.
2. Give each region one primary action. Use segmented controls, toggles, or
   selects for choices, not rows of separate buttons.
3. Never show developer setup text to operators. Raw `VITE_SUPABASE_*` messages
   are an example.
4. Name controls for what the volunteer understands. Use "Show Arabic only", not
   a state name. Keep one name for an action across every screen.
5. Keep text on console chrome at 13px or larger. The 12px readable floor for
   output text is tracked in #187.
6. Attach desktop and narrow-viewport screenshots to every UI change, and a
   lower-third screenshot over a busy background when the output is touched.

## Using design skills

Two skills were reviewed for this brief. Both are Apache-2.0.
`gemini-frontend-design` comes from the `google-gemini/demolab` repository.
`frontend-design` comes from the `anthropics/skills` repository.

Both target marketing sites. Use them as critique lenses on the console.

| Guidance in the skill                                          | Use here                                             |
| -------------------------------------------------------------- | ---------------------------------------------------- |
| Plain copy, sentence case, verb-first actions                  | Adopt                                                |
| Visible focus, reduced motion, AA contrast                     | Adopt                                                |
| One primary action, no cards inside cards, no decorative chips | Adopt for the console                                |
| No text under 13px                                             | Adopt, see rule 5                                    |
| At most three body font sizes                                  | Adapt to four, because the console is dense          |
| No all-caps labels                                             | Adopt, see sentence-case labels                      |
| Look beyond cream and beige                                    | Skip, see palette                                    |
| Hero layouts, scroll motion, image generation, kinetic type    | Skip                                                 |
| Aesthetic risk and a distinctive identity                      | Skip on anything live. Allowed in empty states only. |

## Open items

- Audit the dark theme at desktop and narrow widths, including contrast and
  whether it should follow `prefers-color-scheme`.
- Cut console accents to neutrals plus green.
- Audit the console against this brief before the inline editing redesign in
  #178 is built.
- When the product thesis reaches `main`, replace its Design Direction section
  with a pointer to this file so one document owns the direction.

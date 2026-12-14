# Flow: Lower Third With ASL Corner Clear

Status: stub, not scripted. Drive it by hand with the commands at the end.

**Who:** a volunteer at an event with a sign-language interpreter shown in a
lower corner of the projected or streamed picture.

**Why it matters:** if verse text runs into the interpreter's corner, deaf
attendees lose either the text or the signing.

## Intent

Prove that with a lower corner kept clear, no text block enters that corner at
common output sizes, and long text still fits.

## Draft steps

1. Open the console at 1440x900 and choose the Lower third layout in Display.
2. Turn on "Keep the lower right corner clear".
3. Present, then present 2:282 from search.
4. At 1920x1080 and 1280x720, run the fit check and screenshot `/output`.
5. Repeat with "Keep the lower left corner clear".

## What good looks like

No Arabic, English or footer pixel inside the kept-clear corner, no fit
problems, and text still readable rather than squeezed into a thin column.

## Open questions

- How big is the corner the interpreter needs, as a share of the frame?
- Should the fit check take a keep-out box so this becomes a scripted pass or
  fail?
- Which corner is the default for most venues?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/lower-third-asl
agent-browser --session qa-lower-third-asl set viewport 1440 900
agent-browser --session qa-lower-third-asl open http://127.0.0.1:5173/
agent-browser --session qa-lower-third-asl snapshot -i     # element refs such as @e12
agent-browser --session qa-lower-third-asl screenshot tmp/qa/lower-third-asl/01-console.png
pnpm qa:fit --session qa-lower-third-asl                    # overflow check of the active tab, JSON
agent-browser --session qa-lower-third-asl close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Present** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-lower-third-asl tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

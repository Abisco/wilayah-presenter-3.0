# Flow: Single-Monitor OBS Crop

Status: stub, not scripted. Drive it by hand with the commands at the end.

**Who:** a volunteer streaming the majlis from one laptop. OBS captures the
output and keys or crops it over the camera feed.

**Why it matters:** with one screen there is no projector to spot a problem. A
background that will not key, or text cut by the crop, goes straight to the
stream.

## Intent

Prove the output can be captured at a 1280x720 OBS canvas with a keyable
background and the text inside a predictable crop region.

## Draft steps

1. Open the console at 1440x900.
2. In Display, choose the Keyable layout and the Chroma green output background.
3. Present, then size `/output` to 1280x720.
4. Present a long verse such as 2:282 and run the fit check.
5. Screenshot `/output` and confirm everything outside the text is flat chroma.

## What good looks like

A flat, uniform key colour with no template ornament, and text fully inside the
frame with no fit problems.

## Open questions

- Does OBS capture the `/output` window, or load it as a browser source? A
  browser source could use a transparent background instead of chroma.
- Is the crop region fixed (lower third only), and should the fit check accept
  a crop box?
- On 2026-12-14 the Keyable layout still drew the template background. Is that
  tracked?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/obs-crop
agent-browser --session qa-obs-crop set viewport 1440 900
agent-browser --session qa-obs-crop open http://127.0.0.1:5173/
agent-browser --session qa-obs-crop snapshot -i     # element refs such as @e12
agent-browser --session qa-obs-crop screenshot tmp/qa/obs-crop/01-console.png
pnpm qa:fit --session qa-obs-crop                    # overflow check of the active tab, JSON
agent-browser --session qa-obs-crop close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Present** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-obs-crop tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

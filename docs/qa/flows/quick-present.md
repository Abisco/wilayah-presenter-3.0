# Flow: Quick Present

Status: stub, not scripted. Drive it by hand with the commands at the end.

**Who:** an experienced volunteer used to Wilayah Presenter v2, who types a
reference, presses Enter, and drives with the keyboard.

**Why it matters:** v2 speed is the parity bar. If quick presenting takes more
keystrokes than v2, volunteers will not switch.

## Intent

Prove the v2 loop works from the keyboard: search a reference, present it,
switch languages, and step with Previous and Next.

## Draft steps

1. Open the console at 1440x900 and Present `/output`.
2. Type `2:255` in search and press Enter. The output shows Al-Baqarah 2:255.
3. Switch to Arabic only, then English only, then both, using the output
   language radios and Shift+Q / Shift+E.
4. Use the Previous and Next cards to reach 2:254 and 2:256.
5. Screenshot `/output` after each change.

## What good looks like

Each action changes the output at once, the language toggles never leave the
output empty, and Previous and Next move by one verse.

## Open questions

- Which v2 hotkeys must match exactly, such as arrow keys for Previous and Next?
- On 2026-12-14, Enter picked the hovered search result over the keyboard
  selection. Should this flow cover that?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/quick-present
agent-browser --session qa-quick-present set viewport 1440 900
agent-browser --session qa-quick-present open http://127.0.0.1:5173/
agent-browser --session qa-quick-present snapshot -i     # element refs such as @e12
agent-browser --session qa-quick-present screenshot tmp/qa/quick-present/01-console.png
pnpm qa:fit --session qa-quick-present                    # overflow check of the active tab, JSON
agent-browser --session qa-quick-present close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Present** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-quick-present tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

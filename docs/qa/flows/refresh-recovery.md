# Flow: Refresh and Reopen Recovery

Status: stub, not scripted. Drive it by hand with the commands at the end.

**Who:** a volunteer whose projector laptop slept, whose output window was
closed by mistake, or whose browser crashed mid-programme.

**Why it matters:** the hall should see the current item again at once, never
a loading screen or the wrong verse.

## Intent

Prove `/output` and the console recover the current live item after a reload
or a reopen, with no loading or empty state.

## Draft steps

1. Open the console at 1440x900, Present `/output`, and present 2:255.
2. Reload the `/output` tab. It shows 2:255 with no loading text.
3. Close the `/output` tab, then press F on the console. The new `/output`
   shows 2:255.
4. Reload the console. It still shows 2:255 as live.
5. Screenshot after each step and run the fit check on `/output`.

## What good looks like

Every reload or reopen shows the same live item on its first paint, and the
console and output agree.

## Open questions

- What should `/output` show if the console tab is gone: the last frame, or a
  calm blank?
- Which state must survive a console reload: live item, the Queue, display
  settings?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/refresh-recovery
agent-browser --session qa-refresh-recovery set viewport 1440 900
agent-browser --session qa-refresh-recovery open http://127.0.0.1:5173/
agent-browser --session qa-refresh-recovery snapshot -i     # element refs such as @e12
agent-browser --session qa-refresh-recovery screenshot tmp/qa/refresh-recovery/01-console.png
pnpm qa:fit --session qa-refresh-recovery                    # overflow check of the active tab, JSON
agent-browser --session qa-refresh-recovery close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Output** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-refresh-recovery tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

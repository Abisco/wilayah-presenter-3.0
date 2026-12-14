# Flow: Hadith and Dua Presenting

Status: stub, not scripted. Drive it by hand with the commands at the end.

**Who:** a speaker quoting a hadith, or a reciter leading a dua or ziyarat line
by line.

**Why it matters:** religious text must show the right words with the right
source. A wrong line or a missing citation is worse than no slide.

## Intent

Prove a hadith and a ziyarat can be found, presented with their citation, and
stepped through line by line.

## Draft steps

1. Open the console at 1440x900 and Present `/output`.
2. Open the search filters, narrow to hadith, search "Al-Kafi", and present a
   result. Check the footer names the source.
3. Search "Ziyarat Ashura", present Line 1, then press Next to reach Line 2.
4. Screenshot `/output` after each and run the fit check.

## What good looks like

Arabic and English match the selected line, the footer cites the source, Next
moves exactly one line, and nothing clips.

## Open questions

- Local search has Al-Kafi and Ziyarat Ashura only. Long duas such as Kumayl
  need the cloud corpus; which corpus should this flow assume?
- Sources are marked `review_required`. Should the output or console show that?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/hadith-dua
agent-browser --session qa-hadith-dua set viewport 1440 900
agent-browser --session qa-hadith-dua open http://127.0.0.1:5173/
agent-browser --session qa-hadith-dua snapshot -i     # element refs such as @e12
agent-browser --session qa-hadith-dua screenshot tmp/qa/hadith-dua/01-console.png
pnpm qa:fit --session qa-hadith-dua                    # overflow check of the active tab, JSON
agent-browser --session qa-hadith-dua close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Present** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-hadith-dua tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

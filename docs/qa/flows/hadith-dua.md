# Flow: Hadith and Dua Presenting

Status: stub, not scripted. Drive it by hand with the commands at the end. The tab, browse,
search and hint checks for hadith are scripted in `quick-present` steps 52 to 58.

**Who:** a speaker quoting a hadith, or a reciter leading a dua or ziyarat line
by line.

**Why it matters:** religious text must show the right words with the right
source. A wrong line or a missing citation is worse than no slide.

## Intent

Prove a hadith and a ziyarat can be found, presented with their citation, and
stepped through line by line.

## Draft steps

1. Open the console at 1440x900 and Present `/output`.
2. Open the Hadith Library tab with Alt+2. Check it lists the Al-Kafi chapter
   heading and hadith 1 to 5, page later to hadith 9, click hadith 6 and confirm
   Present turns pending and `/output` did not change. Press Enter, check the
   footer names the source, then press the right arrow and check hadith 7.
3. Search "Hadith 4, Book 2" in the Hadith tab, click the result and check Next
   and Previous name hadith 5 and 3. Type `2:255` and check the one-line Quran
   reference hint appears.
4. Open the More tab with Alt+3, search "Ziyarat Ashura", present Line 1, then
   press Next to reach Line 2.
5. Screenshot `/output` after each and run the fit check.

## What good looks like

Arabic and English match the selected line, the footer cites the source, Next
moves exactly one line, and nothing clips. Switching tabs never changes what is
on air, and a hadith search never lists a Quran verse.

## Open questions

- Local search has Al-Kafi (nine hadith of Book 2, Chapter 1) and Ziyarat Ashura only. Long
  duas such as Kumayl need the cloud corpus; which corpus should this flow assume?
- The Hadith tab starts at Al-Kafi 1/2/1/1 and has no collection or chapter picker, because
  the corpus has no way to list works. A cloud corpus with more hadith is reached by search,
  after which the list follows the pick.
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

The console is `/` and the output is `/output`. **Output** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-hadith-dua tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.

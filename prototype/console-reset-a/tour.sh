#!/bin/bash
# Captures the phase A tour with agent-browser. Usage: tour.sh <port> <out-dir>
# Needs the dev server (pnpm qa:server start --port <port>) and agent-browser.
PORT=${1:-5491}
OUT=${2:-apps/web/public/prototype-tour}
S=tour
BASE="http://127.0.0.1:$PORT/prototype/console"

ab() { agent-browser --session $S "$@" >/dev/null 2>&1; }
js() { agent-browser --session $S eval "$1" >/dev/null 2>&1; }
open() { # url w h
  ab set viewport "$2" "$3"; ab open "$1"; sleep 3
  agent-browser --session $S eval "window.__t={click:(sel,text)=>{const el=[...document.querySelectorAll(sel)].find(b=>(b.innerText||'').trim().startsWith(text)||(b.getAttribute('aria-label')||'').startsWith(text));if(el){el.click();return 'ok'}return 'NOTFOUND '+text},pick:(sel,value)=>{const s=document.querySelector(sel);s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}))}};1" >/dev/null 2>&1
}
shot() { sleep 0.8; agent-browser --session $S screenshot "$OUT/$1.png" >/dev/null 2>&1; echo "shot $1"; }
tab() { js "window.__t.click('nav[aria-label=Library] button','$1')"; sleep 0.4; }
row() { js "window.__t.click('[data-list-row] button','$1')"; sleep 0.3; }
add() { js "window.__t.click('button','Add $1')"; sleep 0.2; }
fill() { agent-browser --session $S fill "$1" "$2" >/dev/null 2>&1; }

fillq() { for n in 1 2 3 4; do js "window.__t.click('[data-column=library] [data-list-row] button','Add 2:25$((n+3))')"; done; sleep 0.3; }
pickwords() { js "(()=>{const t=document.querySelector('[data-wordpicker] [data-lang=english] [data-off]').firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,Math.min(19,t.length));const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-wordpicker]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()"; sleep 0.3; }
LIB='[data-column=library] [data-list-row] button'
# 01 Quran with Al-Baqarah
open "$BASE?at=quran:2.254" 1440 900
shot d01-quran-baqarah-1440x900
# 02 the + icon on every row: always visible, strong on hover and on the selected row
agent-browser --session $S hover "[data-column=library] [data-list-row]:nth-child(14)" >/dev/null 2>&1
shot d02-add-from-row
# 03 queue with four items (verse, whole dua, hadith chapter, notice)
js "window.__t.click('[data-column=library] button','Add 2:255')"
tab Duas; js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','dua:kumayl')"; sleep 0.4; js "window.__t.click('button','+ Dua')"
tab Hadith; js "window.__t.click('button','+ Chapter')"
tab Notices; fill "textarea[aria-label='Notice text']" "Maghrib in 10 minutes"; js "window.__t.click('button','Add to Queue')"
tab Quran
shot d03-queue-four-items
# 04 queue started: Running 1 of 4, arrows follow the Queue
js "window.__t.click('button','Start')"; sleep 0.5; ab press ArrowRight; sleep 0.6
shot d04-queue-running-follow-queue
# 05 Duas with Sets
tab Duas; js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','set:karbala-marshiya')"
shot d05-duas-sets-group
# 06 unsaved set explains why
js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','set:matam-response')"
shot d06-set-unsaved-save-first
# 07 set editor with a live preview
js "window.__t.click('button','New set')"
shot d07-new-set-editor
ab press Escape
# 08 Notices basics, 09 More
open "$BASE?at=quran:2.254" 1440 900
tab Notices
fill "textarea[aria-label='Notice text']" "Maghrib in 10 minutes"
shot d08-notices-basics
js "window.__t.click('button','▸ More')"
shot d09-notices-more
# 10 More display options: only the Display part swaps, the Queue stays visible with Start
open "$BASE?at=quran:2.254" 1440 900
fillq
js "window.__t.click('button','More display')"
shot d10-more-options-queue-visible
# 11 Highlight workspace before a selection, 12 after one, then coloured
open "$BASE?at=quran:2.254" 1440 900
fillq
js "window.__t.click('button','Highlight')"
shot d11-highlight-workspace-before-selection
pickwords
shot d12-highlight-workspace-selected
js "window.__t.click('button','Gold')"
shot d13-highlight-gold-applied
# 14 the same at 1280x720
open "$BASE?at=quran:2.254" 1280 720
js "window.__t.click('button','Highlight')"
shot d14-highlight-1280x720-before
pickwords
shot d15-highlight-1280x720-selected
# 16 queue mid-drag (keyboard lift: green grip, drop line), 17 undo after remove
open "$BASE?at=quran:2.254" 1440 900
fillq
js "document.querySelectorAll('[data-grip]')[0].focus()"
ab press Space; ab press ArrowDown; ab press ArrowDown
shot d16-queue-mid-drag
ab press Escape
js "document.querySelectorAll('[data-grip]')[1].closest('div').querySelectorAll('button')[2].click()"
shot d17-queue-remove-undo
js "window.__t.click('button','Undo')"
# 18 return chip: present a notice during a run, the chip keeps the run
js "window.__t.click('button','Start')"; sleep 0.3; ab press ArrowRight
tab Notices; fill "textarea[aria-label='Notice text']" "Maghrib in 10 minutes"; js "window.__t.click('button','Present now')"
shot d18-return-chip-back-to-verse
# 19 hadith rows, 20 long hadith selected card at 1280x720
open "$BASE?at=quran:2.254" 1440 900
tab Hadith
shot d19-hadith-rows-1440x900
open "$BASE?at=quran:2.254" 1280 720
tab Hadith; row "Ch 1 · H3"
shot d20-long-hadith-selected-card-1280x720
# 21 too-long verse: Part 1 of N, no tiny text
open "$BASE?at=quran:2.281" 1280 720
ab press Enter
shot d21-too-long-part-1-of-2-1280x720
# 22 inventory
open "$BASE?view=inventory" 1440 900
shot d22-inventory
# 23 dual
open "$BASE?monitors=dual&at=quran:2.254" 1440 900
row 2:262
shot d23-dual-selected-vs-live
# 24 1280x720, 25 1024x768, 26 dark, 27 ashura
open "$BASE?budget=1&at=quran:2.254" 1280 720
shot d24-quran-1280x720
open "$BASE?budget=1&at=quran:2.254" 1024 768
shot d25-quran-1024x768
open "$BASE?theme=dark&at=quran:2.254" 1440 900
shot d26-dark-theme
open "$BASE?budget=1&at=dua:ashura.4" 1440 900
tab Duas
shot d27-ashura-instruction-lines
# 28 whole surah and a range as one entry
open "$BASE?at=quran:1.0" 1440 900
js "window.__t.click('button','+ Surah')"
js "window.__t.pick('select[aria-label=Surah]','quran:2')"; sleep 0.3
js "document.querySelectorAll('[data-column=library] [data-list-row] > button:first-child')[3].click()"; sleep 0.2
js "document.querySelectorAll('[data-column=library] [data-list-row] > button:first-child')[8].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}))"
shot d28-whole-surah-and-range
# 29 grouped dua search, 30 hadith search snippet
open "$BASE?at=dua:kumayl.0" 1440 900
fill "input[type=search]" "15"
shot d29-dua-search-line-first
tab Hadith; fill "input[type=search]" "knowledge"
shot d30-hadith-search-snippet
# 31 help
open "$BASE?at=quran:2.254" 1440 900
js "window.__t.click('header button','Help')"
shot d31-help
ab press Escape

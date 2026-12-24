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

LIB='[data-column=library] [data-list-row] button'
# 01 Quran with Al-Baqarah
open "$BASE?at=quran:2.254" 1440 900
shot d01-quran-baqarah-1440x900
# 02 the + icon on every row: faint always, strong on hover and on the selected row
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
# 10 More display options: the right column swaps in place
tab Quran
js "window.__t.click('button','More display')"
shot d10-more-options-swap
# 11 Highlight: words selected, palette ready
open "$BASE?at=quran:2.254" 1440 900
js "window.__t.click('button','Highlight')"
js "(()=>{const t=document.querySelector('[data-lang=english] span').firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,19);const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-wordpicker]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()"
shot d11-highlight-selecting
# 14 highlight applied on air (slide is on air, so it is live at once)
js "window.__t.click('button','Colour selection Green')"
js "(()=>{const t=document.querySelector('[data-lang=english] span:nth-of-type(2)');const n=t?t.firstChild:null;if(!n)return;const r=document.createRange();r.setStart(n,3);r.setEnd(n,24);const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-wordpicker]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()"
js "window.__t.click('button','Colour selection Orange')"
shot d14-highlight-applied
# 12 inventory
open "$BASE?view=inventory" 1440 900
shot d12-inventory
# 13 2:282 warning (720 output)
open "$BASE?res=720&at=quran:2.280" 1440 900
row 2:282
shot d13-2-282-size-warning
# 15 selected not on air + dual
open "$BASE?monitors=dual&at=quran:2.254" 1440 900
row 2:262
shot d15-dual-selected-vs-live
# 16 1280x720, 17 1024x768, 18 390x844, 19 dark, 20 hadith, 21 ashura
open "$BASE?budget=1&at=quran:2.254" 1280 720
shot d16-quran-1280x720
open "$BASE?budget=1&at=quran:2.254" 1024 768
shot d17-quran-1024x768
open "$BASE?at=quran:2.254" 390 844
shot d18-quran-390x844
open "$BASE?theme=dark&at=quran:2.254" 1440 900
shot d19-dark-theme
tab Hadith; row "#3"
shot d20-hadith-long-arabic-dark
open "$BASE?budget=1&at=dua:ashura.4" 1440 900
tab Duas
shot d21-ashura-instruction-lines
# 22 whole surah and a range as one entry
open "$BASE?at=quran:1.0" 1440 900
js "window.__t.click('button','+ Surah')"
js "window.__t.pick('select[aria-label=Surah]','quran:2')"; sleep 0.3
js "document.querySelectorAll('[data-column=library] [data-list-row] > button:first-child')[3].click()"; sleep 0.2
js "document.querySelectorAll('[data-column=library] [data-list-row] > button:first-child')[8].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}))"
shot d22-whole-surah-and-range
# 23 grouped dua search, 24 hadith search snippet
open "$BASE?at=dua:kumayl.0" 1440 900
fill "input[type=search]" "15"
shot d23-dua-search-line-first
tab Hadith; fill "input[type=search]" "knowledge"
shot d24-hadith-search-snippet
# 25 help
open "$BASE?at=quran:2.254" 1440 900
js "window.__t.click('header button','Help')"
shot d25-help
ab press Escape
# 26 More options open at 1280x720, 27 highlight bar at 1280x720
open "$BASE?at=quran:2.254" 1280 720
js "window.__t.click('button','More display')"
shot d26-more-options-1280x720
ab press Escape
js "window.__t.click('button','Highlight')"
shot d27-highlight-1280x720

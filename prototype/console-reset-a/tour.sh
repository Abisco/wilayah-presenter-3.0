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

# 01 Quran with Al-Baqarah
open "$BASE?at=quran:2.254" 1440 900
shot d01-quran-baqarah-1440x900
# 02 add-to-queue from a row (hover the row)
row 2:255; add 2:255
agent-browser --session $S hover "[data-list-row]:nth-child(10)" >/dev/null 2>&1
shot d02-add-from-row
# 03 queue with four items
tab Duas; js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','dua:kumayl')"; sleep 0.4; js "window.__t.click('button','Add all')"
tab Hadith; js "window.__t.click('button','Add all')"
tab Notices; fill "textarea[aria-label='Notice text']" "Maghrib in 10 minutes"; js "window.__t.click('button','Add to Queue')"
tab Quran
shot d03-queue-four-items
# 04 queue started, arrows follow Queue
js "window.__t.click('button','Start')"; sleep 0.5; ab press ArrowRight; sleep 0.6
shot d04-queue-running-follow-queue
# 05 Duas with Sets
tab Duas; js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','set:karbala-marshiya')"
shot d05-duas-sets-group
# 06 unsaved set explains why
js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','set:matam-response')"
shot d06-set-unsaved-save-first
# 07 set editor
js "window.__t.click('button','New set')"
shot d07-new-set-editor
ab press Escape
# 08 Notices basics, 09 More
open "$BASE?at=quran:2.254" 1440 900
tab Notices
shot d08-notices-basics
js "window.__t.click('button','▸ More')"
shot d09-notices-more
# 10 Display more, dialog
tab Quran
js "window.__t.click('button','▸ More display')"
shot d10-display-more-dialog
# 11 Display more, inline
open "$BASE?more=inline&at=quran:2.254" 1440 900
js "window.__t.click('button','▸ More display')"
shot d11-display-more-inline
# 12 inventory
open "$BASE?view=inventory" 1440 900
shot d12-inventory
# 13 2:282 warning (720 output)
open "$BASE?res=720&at=quran:2.280" 1440 900
row 2:282
shot d13-2-282-size-warning
# 14 edit text
js "window.__t.click('button','Edit text')"; sleep 0.3
shot d14-edit-text
# 15 selected not on air + labels with targets + dual
open "$BASE?monitors=dual&at=quran:2.254" 1440 900
row 2:262
shot d15-dual-selected-vs-live
# 16 1280x720, 17 1024x768, 18 390x844, 19 dark, 20 hadith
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

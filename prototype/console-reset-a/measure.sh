#!/bin/bash
# Budget measurements for prototype D (and, with MAIN_PORT, for the shipped console). Prints one JSON line per state.
# Usage: measure.sh <d-port> [main-port]. Needs apps/web/src/areas/prototype-console/d/budget.ts bundled to $BUDGET_JS (esbuild iife, global Budget).
PORT=${1:-5491}
MAIN_PORT=${2:-}
S=measure
ESBUILD=$(find node_modules/.pnpm -path "*esbuild/bin/esbuild" -type f | head -1)
BUDGET_JS=$(mktemp -t budget).js
$ESBUILD apps/web/src/areas/prototype-console/d/budget.ts --bundle --format=iife --global-name=Budget --outfile=$BUDGET_JS >/dev/null 2>&1

js() { agent-browser --session $S eval "$1" 2>&1; }
open() { agent-browser --session $S set viewport "$2" "$3" >/dev/null; agent-browser --session $S open "$1" >/dev/null 2>&1; sleep 3
  agent-browser --session $S eval --stdin < $BUDGET_JS >/dev/null 2>&1
  js "window.__t={click:(sel,text)=>{const el=[...document.querySelectorAll(sel)].find(b=>(b.innerText||'').trim().startsWith(text)||(b.getAttribute('aria-label')||'').startsWith(text));if(el){el.click();return 'ok'}return 'NOTFOUND '+text},pick:(sel,value)=>{const s=document.querySelector(sel);s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}))}};1" >/dev/null; }
measure() { echo "$1 $2 $(js 'JSON.stringify(Budget.measureBudget({root: document.getElementById("console-root") ?? document.body}))' | sed 's/\\"/"/g')"; }
tab() { js "window.__t.click('nav[aria-label=Library] button','$1')" >/dev/null; sleep 0.5; }

for size in "1440 900" "1280 720" "1024 768"; do
  W=${size% *}; H=${size#* }
  open "http://127.0.0.1:$PORT/prototype/console?at=quran:2.0" $W $H
  measure "D quran-baqarah" "${W}x${H}"
  tab Hadith; measure "D hadith" "${W}x${H}"
  tab Duas; measure "D duas-kumayl" "${W}x${H}"
  js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','dua:ashura')" >/dev/null; sleep 0.5; measure "D duas-ashura" "${W}x${H}"
  tab Notices; measure "D notices" "${W}x${H}"
  js "window.__t.click('button','▸ More')" >/dev/null; sleep 0.3; measure "D notices-more" "${W}x${H}"
  tab Quran
  for n in 1 2 3 4; do js "window.__t.click('[data-column=library] [data-list-row] button','Add 2:$n')" >/dev/null; done; sleep 0.5
  measure "D quran-queue-4" "${W}x${H}"
  js "window.__t.click('button','Start')" >/dev/null; sleep 0.5; measure "D run-active-queue-4" "${W}x${H}"
  js "window.__t.click('button','Stop')" >/dev/null; sleep 0.3
  js "(()=>{const t=document.querySelector('[data-card-text] [data-lang=english] [data-off]').firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,Math.min(12,t.length));const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()" >/dev/null; sleep 0.5; measure "D format-popover-open" "${W}x${H}"
  js "document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))" >/dev/null; sleep 0.2
  js "window.__t.click('button','More display')" >/dev/null; sleep 0.5; measure "D more-open" "${W}x${H}"
  echo "QUEUE-MORE ${W}x${H} $(agent-browser --session $S eval --stdin < prototype/console-reset-a/queue-more.js 2>&1)"
  if [ -n "$MAIN_PORT" ]; then
    open "http://127.0.0.1:$MAIN_PORT/" $W $H
    echo "MAIN quran-fatihah ${W}x${H} $(js 'JSON.stringify(Budget.measureBudget({root:document.body,columns:{library:"section[aria-label=Library]",stage:"[aria-label=\"selected slide preview\"]",right:"[aria-label=\"queue and display\"]"},tabs:"nav[aria-label=\"Library content types\"] button",rows:"button[aria-label^=\"Show \"]",rowItems:"button[aria-label^=\"Show \"]"}))' | sed 's/\\"/"/g')"
  fi
done

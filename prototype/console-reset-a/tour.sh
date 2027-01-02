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
pickwords() { js "(()=>{const t=document.querySelector('[data-card-text] [data-lang=$1] [data-off]').firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,Math.min($2,t.length));const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()"; sleep 0.4; }
LIB='[data-column=library] [data-list-row] button'
# 01 Quran with Al-Baqarah
open "$BASE?at=quran:2.254" 1440 900
shot d01-quran-baqarah-1440x900
# 02 hover on a row: the play button (Present now) appears next to the + (Add to queue)
agent-browser --session $S hover "[data-column=library] [data-list-row]:nth-child(6)" >/dev/null 2>&1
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
# 11 word selection in the Selected card: the formatting popover opens just above the words (English)
open "$BASE?at=quran:2.6" 1440 900
pickwords english 14
shot d11-popover-english-selection
# 12 Arabic selection: Italic is disabled (not used for Arabic)
pickwords arabic 12
shot d12-popover-arabic-italic-disabled
# 13 formatting applied: on the card and, because the slide is on air, in the mock output
pickwords english 14
js "window.__t.click('[data-format-popover] button','Orange')"; js "window.__t.click('[data-format-popover] button','B')"; js "window.__t.click('[data-format-popover] button','U')"
pickwords arabic 12
js "window.__t.click('[data-format-popover] button','Blue')"; js "window.__t.click('[data-format-popover] button','B')"
js "document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))"
shot d13-formatting-on-card-and-output
# 14 the same at 1280x720
open "$BASE?at=quran:2.6" 1280 720
pickwords english 14
shot d14-popover-english-1280x720
pickwords arabic 12
js "window.__t.click('[data-format-popover] button','Purple')"; js "window.__t.click('[data-format-popover] button','U')"
shot d15-popover-arabic-formatted-1280x720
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
# 21 too-long verse: the existing warning with Full, Arabic only and English only
open "$BASE?at=quran:2.281" 1280 720
ab press Enter
shot d21-too-long-warning-1280x720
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
# 32 to 43 rounds 5 and 6: the hover card. hoverrow tags the item whose text starts with $1 and hovers it;
# endscroll moves the pointer onto the card and wheels it to the end.
hoverrow() { js "(()=>{document.querySelectorAll('[data-h]').forEach(e=>e.removeAttribute('data-h'));const b=[...document.querySelectorAll('$2')].find(b=>(b.innerText||'').trim().startsWith('$1'));b.scrollIntoView({block:'center'});b.setAttribute('data-h','1')})()"; sleep 0.3; agent-browser --session $S hover "[data-h]" >/dev/null 2>&1; sleep 1; }
endscroll() { agent-browser --session $S hover "[data-text-preview]" >/dev/null 2>&1; sleep 0.4; agent-browser --session $S mouse wheel 4000 >/dev/null 2>&1; sleep 0.6; }
open "$BASE?at=quran:2.254" 1440 900
hoverrow 2:255 "$LIB"
shot d32-card-2255-top-1440x900
endscroll
shot d33-card-2255-end-1440x900
open "$BASE?at=quran:2.281" 1440 900
hoverrow 2:282 "$LIB"
shot d34-card-2282-top-1440x900
endscroll
shot d35-card-2282-end-1440x900
open "$BASE?at=quran:2.254" 1280 720
hoverrow 2:255 "$LIB"
shot d36-card-2255-top-1280x720
endscroll
shot d37-card-2255-end-1280x720
open "$BASE?at=quran:2.281" 1280 720
hoverrow 2:282 "$LIB"
shot d38-card-2282-top-1280x720
endscroll
shot d39-card-2282-end-1280x720
open "$BASE?at=quran:2.254" 1440 900
tab Hadith
hoverrow "Ch 1 · H3" "$LIB"
shot d40-card-hadith-row
tab Quran
fillq
hoverrow "2:255 · Al-Baqarah" "[data-column=right] [data-entry]"
shot d41-card-queue-item
js "window.__t.click('button','Start')"; sleep 0.3
js "(()=>{const b=[...document.querySelectorAll('main button')].find(b=>(b.innerText||'').includes('→'));b.setAttribute('data-h','1')})()"; agent-browser --session $S hover "[data-h]" >/dev/null 2>&1; sleep 1
shot d42-card-next-plain
agent-browser --session $S hover "header" >/dev/null 2>&1; sleep 0.6
shot d43-next-card-plain-no-hover
# 44 to 46 round 7: fixed-height rows in Duas, in search results, and the keyboard highlight in a search
open "$BASE?at=dua:kumayl.0" 1440 900
tab Duas
shot d44-duas-rows-one-line-1440x900
open "$BASE?at=quran:2.254" 1440 900
fill "input[type=search]" "mercy"
shot d45-search-results-one-line-rows
ab press ArrowDown; ab press ArrowDown
shot d46-search-keyboard-highlight
# 47 round 8: close-up of the selected row and its neighbours (dividers hidden next to the selection), 3x from d01
ffmpeg -loglevel error -y -i "$OUT/d01-quran-baqarah-1440x900.png" -vf "crop=420:240:18:390,scale=1260:720:flags=lanczos" "$OUT/d47-selected-row-closeup-dividers.png"
# 48 to 63 round 9. The before images of the selection colour are the round 8 d01 and d26 (green), kept in /tmp/r9/before.
pickrange() { js "(()=>{const spans=[...document.querySelectorAll('[data-card-text] [data-lang=$1] [data-off]')];const at=n=>{for(const sp of spans){const off=Number(sp.dataset.off),len=sp.textContent.length;if(n>=off&&n<=off+len)return [sp.firstChild,n-off]}const last=spans[spans.length-1];return [last.firstChild,last.textContent.length]};const [sn,so]=at($2);const [en,eo]=at($3);const r=document.createRange();r.setStart(sn,so);r.setEnd(en,eo);const s=getSelection();s.removeAllRanges();s.addRange(r);document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))})()"; sleep 0.3; }
# 48 the four mark colours on the mock hall next to unmarked English text
open "$BASE?at=quran:2.255" 1440 900
pickrange english 0 16; js "window.__t.click('[data-format-popover] button','Orange')"
pickrange english 50 72; js "window.__t.click('[data-format-popover] button','Green')"
pickrange english 100 122; js "window.__t.click('[data-format-popover] button','Purple')"
pickrange english 150 172; js "window.__t.click('[data-format-popover] button','Blue')"
js "document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))"
shot d48-four-mark-colours-on-hall
# 49 the Undo button in the card header after a change, then used
shot d49-undo-button-in-card-header
# 50 queue mid-run, then ▶ on another row: the run pauses and the header says Resume
open "$BASE?at=quran:2.254" 1440 900
fillq
js "window.__t.click('button','Start')"; sleep 0.3; ab press ArrowRight; sleep 0.4
js "window.__t.click('[data-column=library] [data-list-row] button','Present 2:250 now')"
shot d51-resume-chip-after-play-on-row
js "window.__t.click('button','Resume')"
shot d52-resumed-at-entry-two
# 53 a lifted queue row (keyboard)
js "document.querySelectorAll('[data-grip]')[1].focus()"
ab press Space; ab press ArrowDown
shot d53-lifted-queue-row
ab press Escape
# 54 the 1280x720 Queue: six entries fit, nine show the cue
open "$BASE?at=quran:2.254" 1280 720
js "(()=>{for(const n of [255,256,257,258,259,260]){[...document.querySelectorAll('[data-column=library] [data-list-row] button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Add 2:'+n))?.click()}})()"
shot d54-queue-six-entries-1280x720
js "(()=>{for(const n of [261,262,263]){[...document.querySelectorAll('[data-column=library] [data-list-row] button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Add 2:'+n))?.click()}})()"
shot d55-queue-nine-entries-scroll-cue-1280x720
# 56 named hadith entries
open "$BASE?at=quran:2.254" 1440 900
tab Hadith
js "(()=>{for(const n of [1,3,5]){[...document.querySelectorAll('[data-column=library] [data-list-row] button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Add Ch 1 · H'+n))?.click()}})()"
shot d56-hadith-queue-entries-named
# 57 help, scrolled to the end
js "window.__t.click('header button','Help')"; sleep 0.3
js "document.querySelector('[role=dialog] > div').scrollTop=99999"
shot d57-help-end
ab press Escape
# 58 before and after of the selection colour, light and dark (left before, right after), the library column only
ffmpeg -loglevel error -y -i /tmp/r9/before/d01.png -i "$OUT/d01-quran-baqarah-1440x900.png" -filter_complex "[0:v]crop=420:300:18:370[a];[1:v]crop=420:300:18:370[b];[a][b]hstack,scale=1680:600:flags=lanczos" "$OUT/d58-selected-before-after-light.png"
ffmpeg -loglevel error -y -i /tmp/r9/before/d26.png -i "$OUT/d26-dark-theme.png" -filter_complex "[0:v]crop=420:300:18:370[a];[1:v]crop=420:300:18:370[b];[a][b]hstack,scale=1680:600:flags=lanczos" "$OUT/d59-selected-before-after-dark.png"
# 61 close-up of the stage with the four mark colours (2x)
ffmpeg -loglevel error -y -i "$OUT/d48-four-mark-colours-on-hall.png" -vf "crop=720:405:446:92,scale=1440:810:flags=lanczos" "$OUT/d61-mark-colours-stage-closeup.png"
# 62 to 72 round 10
clickreal() { js "document.querySelectorAll('$1')[$2].setAttribute('data-t','x')"; agent-browser --session $S click "[data-t=x]" >/dev/null 2>&1; js "document.querySelectorAll('[data-t]').forEach(e=>e.removeAttribute('data-t'))"; sleep 0.4; }
# 62 a Queue entry is clicked mid-run: only a preview, the header still says Running 1/4 and entry 1 stays on air
open "$BASE?at=quran:2.254" 1440 900
fillq
js "window.__t.click('button','Start')"; sleep 0.4
clickreal "[data-entry]" 3
shot d62-queue-click-previews-only
# 63 Go here on that entry (its play button): the run moves and the hall follows
clickreal "[data-column=right] button[aria-label^=\"Go here\"]" 3
shot d63-go-here-moves-the-run
# 64 the formatting bar has its own Undo (1024x768, where the bar used to crowd the header)
open "$BASE?at=dua:kumayl.11" 1024 768
tab Duas
pickrange english 0 10; js "window.__t.click('[data-format-popover] button','Orange')"
pickrange english 20 30; js "window.__t.click('[data-format-popover] button','Purple')"
pickrange english 40 50; js "window.__t.click('[data-format-popover] button','Blue')"
pickrange english 5 12
shot d64-format-bar-with-undo-1024x768
js "document.querySelector('[data-card-text]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))"
shot d65-card-header-full-reference-marks-row-1024x768
# 66 Queue mid-run with a whole surah: status line, skip buttons and the place inside the entry
open "$BASE?at=quran:2.254" 1440 900
js "window.__t.click('[data-column=library] [data-list-row] button','Add 2:255')"
tab Quran
js "window.__t.pick('select[aria-label=Surah]','quran:1')"; sleep 0.3
js "window.__t.click('button','+ Surah')"
js "window.__t.click('button','Start')"; sleep 0.3
ab press Shift+ArrowRight; sleep 0.4; ab press ArrowRight; ab press ArrowRight; sleep 0.4
shot d66-queue-skip-buttons-verse-3-of-7
# 67 green bar = on air, blue-grey = selected: on air 2:255, 2:258 selected; then the same row both
open "$BASE?at=quran:2.254" 1440 900
row 2:258
shot d67-onair-row-green-selected-row-blue-grey
row 2:255
shot d68-row-both-onair-and-selected
# 69 Enter in the search box: first Enter selects, the hint says a second presents
open "$BASE?at=quran:2.254" 1440 900
agent-browser --session $S click "input[type=search]" >/dev/null 2>&1; agent-browser --session $S type "input[type=search]" "2:262" >/dev/null 2>&1; ab press Enter; sleep 0.4
shot d69-search-enter-selects-hint
# 70 Display changed note after a colour change in More display options
open "$BASE?at=quran:2.254" 1440 900
js "window.__t.click('button','More display')"; sleep 0.3
js "window.__t.click('button','High contrast')"; sleep 0.2
js "window.__t.click('button','← Back')"; sleep 0.3
shot d70-display-changed-note
# 71 the Selected banner keeps its word at 1280x720
open "$BASE?at=quran:2.254" 1280 720
row 2:258
shot d71-selected-banner-1280x720
# 76 the strips at 1024x768 with a marked verse: the name stays, the tags shrink
open "$BASE?at=dua:kumayl.11" 1024 768
tab Duas; sleep 0.4
pickrange english 0 10; js "window.__t.click('[data-format-popover] button','Orange')"; sleep 0.4
shot d76-strips-marked-1024x768
# 77 queue entries stay on one line (whole surah, whole dua, hadith chapter, hadith, notice)
open "$BASE?at=quran:1.0" 1440 900
js "window.__t.click('button','+ Surah')"
tab Duas; js "window.__t.pick('select[aria-label=\"Dua, ziyarat or set\"]','dua:kumayl')"; sleep 0.4; js "window.__t.click('button','+ Dua')"
tab Hadith; js "window.__t.click('button','+ Chapter')"
tab Notices; fill "textarea[aria-label='Notice text']" "Maghrib in 10 minutes, please gather near the entrance"; js "window.__t.click('button','Add to Queue')"
tab Quran
shot d77-queue-entries-one-line
# 78 More display options open: the Queue keeps three entries plus Start
open "$BASE?at=quran:1.0" 1280 720
for n in 1 2 3 4 5 6; do js "window.__t.click('[data-column=library] button','Add 1:$n')"; done
js "window.__t.click('button','More display')"; sleep 0.5
shot d78-more-open-queue-1280x720

// Operator help copy. Keep it in step with what the console does; see the help rule in AGENTS.md.
export const operatorHelpQuickStartSteps = [
  'Pick a surah in the Library, or search for the ayah, dua, ziyarat, recitation, or note.',
  'Click a result or slide to preview it. Nothing changes for the room yet.',
  'Press Present (or Enter) to put it on air, then use Next and Previous.',
] as const

export const operatorHelpDetailSections: ReadonlyArray<{
  title: string
  summary: string
  items: ReadonlyArray<{
    title: string
    description: string
  }>
}> = [
  {
    title: 'Find and choose content',
    summary: 'Search, the selected slide, the Library, and the Queue.',
    items: [
      {
        title: 'Library and search',
        description:
          'The Library on the left lists what you can present. Quran shows every verse of the surah you pick, with its text; the selected verse stays in view and a dot marks the one on air. The tabs above the search box (Quran, Hadith, Duas, Notices and Recitations) change only what the Library lists, never what is selected or on air; click one, or press Alt+1, Alt+2 and so on (the number of the tab, counted by key position, even from inside the search box; it does not type a symbol in other text fields). A bare digit is not a tab key: it starts a Quran reference search. Hadith lists the Al-Kafi chapter with the hadith either side of your pick; the Load earlier and Load later buttons add more, and the list says when it is loading, could not load (with Retry) or has reached the end (with Check again). Opening a hadith from a search shows its neighbours. Duas lists the lines of Ziyarat Ashura with their text, the one dua or ziyarat this console holds, and pages like Hadith; every other dua or ziyarat, such as Dua Kumayl, comes from the online library, so search for it, and if the search finds nothing the Library says the online library may be unreachable. Notices holds the notice editor and your saved notices (see Announcements below). Recitations lists the sets you created: pick a set in the box and its slides appear with their text, then select one and press Present. A set the output window cannot load shows a note and keeps Present off, so selecting it only previews it. Type a reference, title, or words from the text and the results replace the list, searching only the tab you are on, so a hadith search never lists a verse and a Quran search never lists a hadith. If you type a verse reference such as 2:255 in another tab, a line under the box says it looks like a Quran reference and Search Quran takes the text to the Quran tab. Type 2:255 and press Enter to put that verse on air. For words, wait for the results (the list dims and says Searching while they load), then arrow up and down move the highlighted result and Enter presents the highlighted one, never the row under the mouse. If you press Enter before the results appear, nothing is presented: press Enter again when they do (this includes a surah number or name; only a verse reference such as 2:255 goes live straight away). Shift+Enter adds it to the Queue and Esc clears the search. Clicking a result only selects it. A digit pressed outside any field starts a Quran reference search. In the Quran list, Tab reaches the selected slide, then arrow up and down, Home, End, Page Up and Page Down move between slides, and Enter or Space selects the focused one without putting it on air. If the Quran text fails to load, the Library says so with a Retry button, the selected slide reads Not loaded, and Present and Enter stay off until the text is back.',
      },
      {
        title: 'Selected and On air',
        description:
          'The status row shows On air (what the room sees) beside Selected (what you are previewing). Clicking a result, slide, or Queue row only changes Selected. Present, or Enter, puts the selection on air; the Present button turns green while they differ. After you click a result, slide, Queue row, Next or Previous with a mouse or touch, focus moves to Present, so Enter then presents. From the keyboard, Enter or Space on a focused button only activates that button and focus stays on it, so a second press repeats it; Tab to Present to put the selection on air. After a mouse click on Blank, Enter presents the pending selection. Press Enter in search to present the first or highlighted result.',
      },
      {
        title: 'Queue',
        description:
          "The Queue, in the right column, holds tonight's order across different sources and custom slides. Add search results to it, remove rows with the bin button, and press Start to select the first row and put it on air. Start is greyed out, with a note, while the Queue is empty.",
      },
      {
        title: 'Next and Previous follow your last pick',
        description:
          'There is no Browse or Playlist switch. Pick a Library slide or a search result and the arrows follow the Library, one slide at a time. Pick a Queue row, or press Start, and they follow the Queue. Both the Next and Previous buttons carry a Library or Queue tag, the Queue panel says it too, and the buttons show the slide they will go to. Glance at the tag before you press: the arrows carry the room along. At the end of the Queue the arrows stop: they never jump to the Library by themselves. Removing the last Queue row hands the arrows back to the Library, and the room keeps what it was showing; if something is on air, your selection moves to that slide, so Next and Previous count from what the room shows, and nothing changes until you press them or Present. Notices and other temporary slides are picked outside the Library order, so the arrows continue from the last Library slide you picked, which may not be where you were. If the tag says Library, check the slide on Next first. Start is greyed out, with the reason, while the Queue is running, while its first slide is still loading (or could not be loaded: remove row 1), and while the Queue is empty; below 1280 pixels wide a Start bar under the stage keeps it next to the hall. Start always leaves focus on Present.',
      },
    ],
  },
  {
    title: 'Present and share',
    summary: 'Projector output and Follow rooms.',
    items: [
      {
        title: 'Output',
        description:
          'Output opens the separate output window for the projector, stream, or room display.',
      },
      {
        title: 'Next and Previous',
        description:
          'Next and Previous move the selection one slide. When something is on air, the new selection goes on air too, counted from the selection and not from what the room sees, so the room can skip slides you only previewed. Press Present or Enter first if the room should stay in step with you. With nothing on air they only preview.',
      },
      {
        title: 'Blank',
        description:
          'Press B or the Blank button to clear the output to its background colour, with no text. The console says On air: Blank until you present, step, or press B again. The preview keeps showing your selection. Follow room devices go blank too.',
      },
      {
        title: 'Follow',
        description:
          'When Follow is available, sign in to start a room and show a code or QR card for personal devices.',
      },
      {
        title: 'Operator control',
        description:
          'The Library, the Queue, Display, and Next stay under your control while the room follows along.',
      },
    ],
  },
  {
    title: 'Advanced display',
    summary: 'Style, layout, backgrounds, colors, and text size.',
    items: [
      {
        title: 'Visual style and background',
        description:
          'Choose the overall look for the output. The output starts as plain black, ready to layer in OBS as a Browser Source. Pick a colour, a style background (the pattern) or an image to change it. These change the room display, not the operator controls.',
      },
      {
        title: 'Layout',
        description:
          'Pick the output shape that fits the screen, stream, or lower-third use case. A prepared announcement or deck set can ask for its own layout while it is live; presenting the next slide brings back the layout you chose, and picking a layout here takes over for the item that is on air.',
      },
      {
        title: 'Text size',
        description:
          'Set the largest size for Arabic and English, or press Alt+Q/W (Arabic) and Alt+E/R (English) to step it by 2px. Longer text shrinks to fit the output. If it must go under 12px, a red warning appears under the preview with Show only Arabic and Show only English buttons. They change the room, so they stay greyed out, with a note, until the selected slide is on air; nothing on the live output changes until you click one.',
      },
      {
        title: 'Arabic and Translation',
        description:
          'Hide either text layer when the room needs a simpler view or only one language.',
      },
      {
        title: 'Prepared text',
        description:
          'Style or locally adjust the text of the selected slide (the one in the preview, named above the editor) without changing the source record. If that slide is also on air, the room sees each edit. Edits to religious text (Quran, Hadith, dua, ziyarat, and prepared sets) last only while that slide is selected or on air; once it is neither, it goes back to the library text. An Edited tag on the On air or Selected card means the text differs from the library. Present now (or Enter in search) on a verse that is on air with edits replaces the edits with library text. Follow room devices always show the library text, never your edit. The rest of the Display panel changes what is on air.',
      },
      {
        title: 'Colors',
        description:
          'Adjust box, Arabic, translation, metadata, and opacity when the selected style needs a small override.',
      },
    ],
  },
  {
    title: 'Create program content',
    summary: 'Recitations, announcements, timers, and countdowns.',
    items: [
      {
        title: 'Recitations',
        description:
          'New set, beside the title at the top of the Recitations tab, opens the set builder in place of the list: paste a noha, matam, marshiya or qasida, then Save set, Add all or Present. Edit, beside the set box on the Recitations tab, opens that set in the same builder. Present and Add all refuse a set the output window cannot load, and a slide of such a set can be selected but not put on air, from the tab or from search. Back (or Esc) returns to the Library and keeps your draft; Alt+digit, or a digit pressed outside its fields, also leaves the editor for that tab or search and keeps the draft. A set that only this browser holds cannot be saved in place: its editor says so, and Save copy to cloud stores your edited text as a new set in your cloud library when you are signed in. Present refuses a set whose text was edited and not saved, because the output window would show the old words.',
      },
      {
        title: 'Announcements',
        description:
          'Open the Notices tab (Alt+4) to write quick text, alerts, notes, timers and other one-off slides. The editor comes first, with Quick starts below Present now and your saved notices listed under them with their text; clicking one only selects it, and Present or Enter puts it on air. In the editor, Add to Queue sits beside the text label and only queues the slide; Present now is the green button below the fields and puts it on air at once; Enter in a field never does. Your draft stays when you switch tabs or between Text and Timer (a timer is saved without the text, and the editor says so). A Quick start or saved item loaded over text you typed asks first (Replace draft, or Keep draft, which Esc also chooses); only Clear empties the draft. A salaat countdown ends at its prayer time, so it is worked out again when you press Present now, it cannot be added to the Queue, and it will not present once the prayer has passed.',
      },
      {
        title: 'Timers and salaat countdowns',
        description:
          'Use timed announcement content when the room needs a countdown or a visible time reminder.',
      },
    ],
  },
  {
    title: 'Account and feedback',
    summary: 'Saved work, workspace access, bugs, and suggestions.',
    items: [
      {
        title: 'Account',
        description:
          'Sign in when you need saved work, workspace access, or Follow room features.',
      },
      {
        title: 'Feedback',
        description:
          'Send bugs or suggestions from the operator screen. If sending fails, the note stays local.',
      },
    ],
  },
]

export interface DeckValidationSample {
  id: string
  title: string
  inspirationLabel: string
  rawText: string
}

export const deckValidationSamples: readonly DeckValidationSample[] = [
  {
    id: 'sample:fatimiyyah-noha',
    title: 'Fatimiyyah noha validation sample',
    inspirationLabel:
      'Inspired by common Fatimiyyah noha workflows, including Irfan Haider-style programs. Text is synthetic.',
    rawText: `Title: Fatimiyyah Noha Validation Sample
Type: noha
Language: ur
Translation language: en
Transliteration language: en
Theme: theme:fatimiyyah
Tags: Bibi Fatimah, Fatimiyyah, sad, noha, ur
Notes: Synthetic validation text only; not lyrics from any reciter.

[Chorus]
Ya Zahra, ya Zahra
Transliteration: Ya Zahra, ya Zahra
Translation: O Zahra, our hearts remember your sorrow
---

[Verse 1]
Madinah ki raat mein gham ka samaa
Transliteration: Madinah ki raat mein gham ka samaa
Translation: In the night of Madinah, grief fills the air
Ye majlis sada deti hai ya Zahra
Transliteration: Ye majlis sada deti hai ya Zahra
Translation: This gathering calls out, O Zahra
---

[Chorus]
---

[Verse 2]
Darwaze ka zikr hai ashkon ke saath
Translation: The door is remembered through tears
Sabr ka paigham hai har ek saans
Translation: Every breath carries a message of patience`,
  },
  {
    id: 'sample:karbala-marshiya',
    title: 'Karbala marshiya validation sample',
    inspirationLabel:
      'Inspired by majlis marshiya slide workflows, including Mir Hasan Mir and Mohammed Abbas Karim-style programs. Text is synthetic.',
    rawText: `Title: Karbala Marshiya Validation Sample
Type: marshiya
Language: ur
Translation language: en
Theme: theme:karbala-dark
Tags: Karbala, Imam Hussain, Ashura, grief, marshiya, ur
Notes: Synthetic validation text only; not lyrics from any reciter.

[Verse 1]
Karbala ki zameen pe wafaa bolti rahi
Translation: On the plains of Karbala, loyalty kept speaking
Har qadam par shahadat ki sada goonjti rahi
Translation: At every step, the call of sacrifice echoed
---

[Verse 2]
Shaam dhalti rahi, alam uthta raha
Translation: Evening fell, and the standard still rose
Hussain ka naam dilon mein basta raha
Translation: The name of Hussain remained alive in hearts
---

[Chorus]
Ya Hussain, ya Hussain
Translation: O Hussain, O Hussain`,
  },
  {
    id: 'sample:matam-response',
    title: 'Matam response validation sample',
    inspirationLabel:
      'Inspired by Servants of Zahra-style response workflows. Text is synthetic.',
    rawText: `Title: Matam Response Validation Sample
Type: matam
Language: en
Translation language: en
Theme: theme:transparent-lower-third
Tags: Matam, response, Imam Hussain, Ashura, en
Notes: Synthetic validation text only; not lyrics from any reciter.

[Chorus]
Hussain, Hussain
Translation: Hussain, Hussain
---

[Verse 1]
The room answers softly with one name
The hands rise together in grief and love
---

[Chorus]
---

[Verse 2]
The standard reminds every heart to return
The majlis keeps the promise alive`,
  },
]

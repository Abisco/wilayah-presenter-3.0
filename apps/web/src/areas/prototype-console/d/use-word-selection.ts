import { useState, type KeyboardEvent } from 'react'

import { snapToWords, wordIndexAt, wordsOf, type MarkLang, type MarkRange } from './marks'

export interface WordSelection {
  lang: MarkLang
  anchor: number
  head: number
}

// Selection by word index over immutable text. Mouse drags are snapped to whole words; Shift+arrows extend.
export function useWordSelection(textOf: (lang: MarkLang) => string) {
  const [selection, setSelection] = useState<WordSelection | null>(null)

  const range: MarkRange | null = (() => {
    if (!selection) {
      return null
    }

    const words = wordsOf(textOf(selection.lang))
    const first = words[Math.min(selection.anchor, selection.head)]
    const last = words[Math.max(selection.anchor, selection.head)]

    return first && last
      ? { lang: selection.lang, start: first.start, end: last.end }
      : null
  })()

  function fromMouse() {
    const native = window.getSelection()

    if (!native || native.isCollapsed || !native.anchorNode || !native.focusNode) {
      return
    }

    const point = (node: Node, offset: number) => {
      const element = node instanceof Element ? node : node.parentElement
      const holder = element?.closest<HTMLElement>('[data-off]')
      const lang = element?.closest<HTMLElement>('[data-lang]')?.dataset.lang as
        | MarkLang
        | undefined

      return holder && lang
        ? { lang, at: Number(holder.dataset.off) + (node instanceof Text ? offset : 0) }
        : null
    }
    const from = point(native.anchorNode, native.anchorOffset)
    const to = point(native.focusNode, native.focusOffset)

    if (!from || !to) {
      return
    }

    const text = textOf(from.lang)
    const end = to.lang === from.lang ? to.at : text.length
    const snapped = snapToWords(text, Math.min(from.at, end), Math.max(from.at, end))
    const words = wordsOf(text)

    native.removeAllRanges()

    if (snapped) {
      setSelection({
        lang: from.lang,
        anchor: wordIndexAt(words, snapped.start),
        head: wordIndexAt(words, snapped.end - 1),
      })
    }
  }

  // Returns true when the key was a word-selection key (the caller then stops it reaching the hall hotkeys).
  function fromKey(event: KeyboardEvent, hasArabic: boolean) {
    const arrow = event.key.startsWith('Arrow')

    // Plain arrows keep stepping the hall unless there is a selection to move.
    if (!arrow || (!selection && !event.shiftKey)) {
      return false
    }

    event.preventDefault()
    const lang: MarkLang = selection?.lang ?? (hasArabic ? 'arabic' : 'english')
    const words = wordsOf(textOf(lang))

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const other: MarkLang = lang === 'arabic' ? 'english' : 'arabic'

      if (textOf(other)) setSelection({ lang: other, anchor: 0, head: 0 })

      return true
    }

    const forward = (event.key === 'ArrowRight') !== (lang === 'arabic')
    const head = Math.max(
      0,
      Math.min(
        words.length - 1,
        (selection ? selection.head : forward ? -1 : words.length) + (forward ? 1 : -1),
      ),
    )

    setSelection({
      lang,
      head,
      anchor: event.shiftKey && selection ? selection.anchor : head,
    })
    return true
  }

  return { selection, range, clear: () => setSelection(null), fromMouse, fromKey }
}

import { sameCursor } from './corpus'
import type { ModelD } from './model'
import type { PreviewSource } from './text-preview-store'

export interface PreviewContent {
  reference: string
  title: string
  arabic: string
  english: string
  chips: { text: string; tone: 'air' | 'selected' | 'queue' }[]
  // Set when the entry holds a range, so the preview says it shows only the first slide.
  more: string
}

type Source = Pick<ModelD, 'lookup' | 'queue' | 'cursor' | 'live' | 'blank'>

// Everything the preview shows for one item. The data has no transliteration, and for hadith the Arabic is the whole
// text including the chain of narrators, not the matn, so hadith show the English matn alone.
export function previewContent(
  model: Source,
  source: PreviewSource,
): PreviewContent | null {
  const sequence = model.lookup(source.cursor.sequenceId)
  const slide = sequence.slides[source.cursor.index]

  if (!slide) return null

  const name = sequence.title.replace(/^\d+\. /, '')
  const last = source.end ?? source.cursor.index
  const within = (at: { sequenceId: string; index: number } | null) =>
    at !== null &&
    at.sequenceId === source.cursor.sequenceId &&
    at.index >= source.cursor.index &&
    at.index <= last
  const position = model.queue.findIndex(
    (entry) =>
      entry.cursor.sequenceId === source.cursor.sequenceId &&
      entry.cursor.index <= last &&
      (entry.end ?? entry.cursor.index) >= source.cursor.index,
  )
  const chips: PreviewContent['chips'] = []

  if (!model.blank && within(model.live)) chips.push({ text: 'On air', tone: 'air' })
  if (within(model.cursor)) chips.push({ text: 'Selected', tone: 'selected' })
  if (position >= 0) chips.push({ text: `In queue (#${position + 1})`, tone: 'queue' })

  const count = last - source.cursor.index

  if (sequence.group === 'hadith') {
    return {
      reference: source.name ?? `Ch 1 · H${slide.label.replace('Hadith ', '')} · Al-Kafi`,
      title: sequence.title,
      arabic: '',
      english: slide.gist,
      chips,
      more: count > 0 ? `+ ${count} more hadith in this entry` : '',
    }
  }

  const dua = sequence.group === 'dua' || sequence.group === 'set'

  return {
    reference:
      source.name ??
      (sequence.group === 'notice' ? 'Notice' : `${name} · ${slide.label}`),
    title: dua ? `From ${name}, ${slide.footerRight}` : sequence.subtitle,
    arabic: slide.arabic,
    english: sequence.group === 'surah' ? slide.gist : slide.english,
    chips,
    more:
      count > 0
        ? `+ ${count} more ${count === 1 ? 'slide' : 'slides'} in this entry`
        : '',
  }
}

export function sameSource(a: PreviewSource | null, b: PreviewSource | null): boolean {
  return a !== null && b !== null && sameCursor(a.cursor, b.cursor) && a.end === b.end
}

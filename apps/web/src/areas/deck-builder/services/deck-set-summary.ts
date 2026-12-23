import type { DeckSetDraft } from './deck-builder'

export function getSavedDeckSummary(draft: DeckSetDraft): string {
  const slideCount = draft.sections.reduce(
    (count, section) => count + section.slides.length,
    0,
  )
  const slideLabel = slideCount === 1 ? 'slide' : 'slides'

  return `${slideCount} ${slideLabel} - ${draft.updatedAt.slice(0, 10)}`
}

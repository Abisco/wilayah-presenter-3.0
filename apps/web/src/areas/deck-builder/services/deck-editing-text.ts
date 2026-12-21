import type { DeckChorusDraft, DeckSetDraft, DeckSlideDraft } from './deck-builder'

export function serializeDeckSetDraftForEditing(draft: DeckSetDraft): string {
  const lines = [
    `Title: ${draft.title}`,
    `Type: ${draft.kind}`,
    `Language: ${draft.language}`,
    `Transliteration language: ${draft.transliterationLanguage}`,
    `Translation language: ${draft.translationLanguage}`,
    `Layout: ${draft.preferredOutputLook}`,
    `Theme: ${draft.themeId}`,
  ]

  if (draft.tags.length > 0) {
    lines.push(`Tags: ${draft.tags.map((tag) => tag.label).join(', ')}`)
  }

  if (draft.sourceNote) {
    lines.push(`Notes: ${draft.sourceNote}`)
  }

  lines.push('')

  const emittedChorusIds = new Set<string>()

  draft.sections.forEach((section) => {
    section.slides.forEach((slide, slideIndex) => {
      const chorus = slide.chorusRefId
        ? draft.choruses.find((candidate) => candidate.id === slide.chorusRefId)
        : null

      if (chorus) {
        lines.push(`[${chorus.label || 'Chorus'}]`)

        if (!emittedChorusIds.has(chorus.id)) {
          appendDeckBlockLines(lines, chorus)
          emittedChorusIds.add(chorus.id)
        }
      } else {
        lines.push(`[${slide.title || `Verse ${slideIndex + 1}`}]`)
        appendDeckBlockLines(lines, slide)
      }

      lines.push('---', '')
    })
  })

  return lines.join('\n').trim()
}

function appendDeckBlockLines(
  lines: string[],
  block: Pick<
    DeckSlideDraft | DeckChorusDraft,
    'sourceLines' | 'transliterationLines' | 'translationLines'
  > & { notes?: string },
): void {
  block.sourceLines.forEach((line) => lines.push(line.text))
  block.transliterationLines.forEach((line) =>
    lines.push(`Transliteration: ${line.text}`),
  )
  block.translationLines.forEach((line) => lines.push(`Translation: ${line.text}`))

  if (block.notes) {
    block.notes.split('\n').forEach((note) => lines.push(`Note: ${note}`))
  }
}

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem, ContentKind, ModerationState } from '@wilayah/domain'

export function createSampleContentItem(input: {
  id: string
  kind: ContentKind
  title?: string
  text?: string
  tagLabel?: string
  moderationState?: ModerationState
}): ContentItem {
  const now = '2026-06-19T00:00:00.000Z'

  return {
    id: input.id,
    kind: input.kind,
    title: input.title ?? 'Sample content',
    segments: [
      createTextSegment({
        id: `${input.id}:segment`,
        role: input.kind === 'announcement' ? 'instruction' : 'primary',
        text: input.text ?? 'Sample text',
        language: 'en',
      }),
    ],
    source: {
      sourceKind: input.kind === 'announcement' ? 'manual' : 'curated_shia_library',
      label: input.kind === 'announcement' ? 'Manual operator entry' : 'Curated source',
    },
    tags: input.tagLabel
      ? [{ id: `${input.id}:tag`, label: input.tagLabel, category: 'topic' }]
      : [],
    moderationState: input.moderationState ?? 'private',
    createdAt: now,
    updatedAt: now,
  }
}

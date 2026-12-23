import type { ContentItem } from '@wilayah/domain'

/** A rubric such as "Recite three times": English guidance that is not itself a line of the dua. */
export function isInstructionContent(item: ContentItem): boolean {
  const spoken = item.segments.filter((segment) => segment.role !== 'metadata')

  return spoken.length > 0 && spoken.every((segment) => segment.role === 'instruction')
}

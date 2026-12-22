import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

/** True when the operator's Prepared text differs from the source on any segment. */
export function hasPresentationEdit(content: ContentItem | null | undefined): boolean {
  return content?.segments.some((segment) => segment.presentationText) ?? false
}

/** Religious text the operator edited: session-held, never part of any content cache. */
export function isEditedReligiousContent(
  content: ContentItem | null | undefined,
): boolean {
  return !!content && isReligiousContent(content.kind) && hasPresentationEdit(content)
}

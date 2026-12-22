import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

/** Any `presentationText` is an operator edit; revisit when the library carries rich text. */
export function hasPresentationEdit(content: ContentItem | null | undefined): boolean {
  return content?.segments.some((segment) => segment.presentationText) ?? false
}

export function isEditedReligiousContent(
  content: ContentItem | null | undefined,
): boolean {
  return !!content && isReligiousContent(content.kind) && hasPresentationEdit(content)
}

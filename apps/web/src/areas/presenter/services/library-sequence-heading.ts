import type { ContentItem } from '@wilayah/domain'

import type { LibraryBrowse } from './library-tabs'

type SequenceBrowse = Extract<LibraryBrowse, { kind: 'sequence' }>

/** The line above a sequence list, from the first item shown. Empty when the item has no work label. */
export function getSequenceHeading(
  item: ContentItem | undefined,
  style: SequenceBrowse['heading'],
): string {
  const work = item?.source.workLabel?.trim() ?? ''
  const subtitle = item?.source.workSecondaryLabel?.trim() ?? ''

  if (style === 'work-and-subtitle') {
    return [work, subtitle].filter(Boolean).join(' · ')
  }

  return subtitle || work
}

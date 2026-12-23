import type { ContentItem } from '@wilayah/domain'

const noticeKinds: readonly ContentItem['kind'][] = [
  'announcement',
  'custom_text',
  'lecture_note',
]

/** Saved announcements, custom text and lecture notes, newest first. Decks and corpus works are not notices. */
export function selectSavedNotices(
  items: readonly ContentItem[],
): readonly ContentItem[] {
  return items
    .map((item, index) => ({ index, item }))
    .filter(({ item }) => noticeKinds.includes(item.kind))
    .sort(
      (left, right) =>
        right.item.updatedAt.localeCompare(left.item.updatedAt) ||
        left.index - right.index,
    )
    .map(({ item }) => item)
}

/** The word in a notice row's label column: what kind of notice it is. */
export function getNoticeRowLabel(item: ContentItem): string {
  if (item.announcementTimer) {
    return 'Timer'
  }

  if (item.kind === 'announcement') {
    return 'Alert'
  }

  return item.kind === 'lecture_note' ? 'Note' : 'Text'
}

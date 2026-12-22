import type { FollowRoomSnapshotStripItem } from '@wilayah/domain'

/** The small caption on a strip card. A blank row is always "Blank", never a stale or empty label. */
export function getFollowRoomStripLabel(
  item: FollowRoomSnapshotStripItem,
  selected: boolean,
): string {
  if (item.blanked) {
    return 'Blank'
  }

  if (selected && !item.current) {
    return 'Reading'
  }

  return item.current ? 'Live item' : item.sourceLabel
}

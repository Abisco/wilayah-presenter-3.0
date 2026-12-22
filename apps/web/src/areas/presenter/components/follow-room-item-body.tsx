import type { FollowRoomSnapshotItem, FollowRoomSnapshotSegment } from '@wilayah/domain'

export function FollowRoomItemBody({ item }: { item: FollowRoomSnapshotItem }) {
  if (item.blanked) {
    return <p className="text-sm font-semibold text-muted">The screen is blank.</p>
  }

  return item.segments.map((segment) => (
    <FollowRoomSegment key={segment.id} segment={segment} />
  ))
}

function FollowRoomSegment({ segment }: { segment: FollowRoomSnapshotSegment }) {
  const primary = segment.role === 'primary'
  const rtl = segment.direction === 'rtl'

  return (
    <p
      className={[
        primary
          ? 'text-2xl font-bold leading-loose sm:text-4xl'
          : 'text-base font-semibold leading-relaxed text-muted sm:text-lg',
        rtl ? 'text-right font-arabic' : 'text-left',
      ].join(' ')}
      dir={segment.direction}
      lang={segment.language}
    >
      {segment.text}
    </p>
  )
}

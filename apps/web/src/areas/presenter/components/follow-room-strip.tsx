import type { FollowRoomSnapshotStripItem } from '@wilayah/domain'
import { Panel } from '@wilayah/ui/components'

import { getFollowRoomStripLabel } from '../services'

export function FollowRoomStrip({
  currentContentId,
  items,
  onDetach,
}: {
  currentContentId: string
  items: readonly FollowRoomSnapshotStripItem[]
  onDetach: (contentId: string) => void
}) {
  return (
    <Panel className="min-w-0 overflow-hidden p-3" tone="soft">
      <div
        aria-label="Visible room items"
        className="flex min-w-0 snap-x gap-2 overflow-x-auto pb-1"
      >
        {items.map((item) => {
          const selected = item.contentId === currentContentId
          const readable = Boolean(item.item)

          return (
            <button
              aria-current={selected ? 'true' : undefined}
              className={[
                'min-h-20 w-52 shrink-0 snap-start rounded-compact border p-3 text-left transition-colors',
                selected && !item.current
                  ? 'border-saffron/70 bg-saffron/10 text-ink'
                  : item.current
                    ? 'border-green/60 bg-green/10 text-ink'
                    : 'border-line bg-surface hover:border-saffron hover:bg-soft',
                readable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
              ].join(' ')}
              disabled={!readable}
              key={item.id}
              onClick={() => onDetach(item.contentId)}
              title={item.blanked ? 'Blank' : item.title}
              type="button"
            >
              <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                {getFollowRoomStripLabel(item, selected)}
              </span>
              <span className="mt-1 line-clamp-2 block text-sm font-bold leading-tight">
                {item.blanked ? 'Blank' : item.title}
              </span>
              {item.blanked ? null : (
                <span className="mt-1 line-clamp-2 block text-xs font-semibold text-muted">
                  {item.summary}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </Panel>
  )
}

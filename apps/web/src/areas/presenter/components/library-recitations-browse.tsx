import { Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'

import { getBrowserStorage } from '../../../lib/browser-storage'
import { getDeckSetBlockReason } from '../../deck-builder/services'
import { getRecitationSetOfContentId, groupRecitationSets } from '../services'
import type { LibraryBrowseProps, LibraryRecitationsProps } from './library-browse-types'
import { LibrarySlideList } from './library-slide-list'

export interface LibraryRecitationsBrowseProps extends LibraryBrowseProps {
  recitations: LibraryRecitationsProps
}

/** The Recitations tab: pick a set, then its slides. Picking a set never moves the selection. */
export function LibraryRecitationsBrowse({
  onAirContentId,
  onAirMark,
  onSelect,
  recitations,
  selectedContentId,
}: LibraryRecitationsBrowseProps) {
  const sets = useMemo(() => groupRecitationSets(recitations.items), [recitations.items])
  const selectedSet = getRecitationSetOfContentId(sets, selectedContentId)
  const [browsedSetId, setBrowsedSetId] = useState<string | null>(null)
  const [seenSelectedId, setSeenSelectedId] = useState(selectedContentId)

  // The list follows a selection that moves from outside it, but a set the operator
  // chose stays until the selection moves again.
  if (seenSelectedId !== selectedContentId) {
    setSeenSelectedId(selectedContentId)

    if (selectedSet) {
      setBrowsedSetId(selectedSet.id)
    }
  }

  const browsed =
    sets.find((set) => set.id === browsedSetId) ?? selectedSet ?? sets[0] ?? null
  // Read on each render: what the output can load is whatever its library holds now.
  const blockReason = browsed
    ? getDeckSetBlockReason(getBrowserStorage(), browsed.slides)
    : null

  if (!browsed) {
    return (
      <div className="grid gap-1 px-1 py-2 text-sm text-muted" data-library-state="empty">
        <p className="font-semibold text-ink">No recitation sets yet.</p>
        <p>Use New set above to paste a noha, matam, marshiya or qasida.</p>
      </div>
    )
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-1.5">
        <select
          aria-label="Recitation set"
          className="h-8 min-w-0 flex-1 cursor-pointer rounded-compact border border-line bg-surface px-2 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
          data-library-recitation-set={browsed.id}
          onChange={(event) => setBrowsedSetId(event.target.value)}
          value={browsed.id}
        >
          {sets.map((set) => (
            <option key={set.id} value={set.id}>
              {set.title}
            </option>
          ))}
        </select>
        {recitations.onEdit && recitations.canEdit?.(browsed.id) ? (
          <Button
            aria-label={`Edit ${browsed.title}`}
            className="shrink-0"
            onClick={(event) => recitations.onEdit?.(browsed.id, event)}
            size="sm"
            title="Edit this set"
            type="button"
          >
            <Pencil aria-hidden="true" size={14} />
            Edit
          </Button>
        ) : null}
      </div>
      <p
        className="shrink-0 px-0.5 text-xs font-semibold text-muted"
        data-library-recitation-caption="true"
      >
        {browsed.title} · {browsed.kind} · {browsed.slides.length}{' '}
        {browsed.slides.length === 1 ? 'slide' : 'slides'}
      </p>
      {blockReason ? (
        <p
          className="shrink-0 rounded-compact border border-saffron/40 bg-saffron/10 px-2 py-1.5 text-xs font-bold text-ink"
          data-library-recitation-blocked="true"
          role="status"
        >
          {blockReason}
        </p>
      ) : null}
      <LibrarySlideList
        ariaLabel={`Slides of ${browsed.title}`}
        labelFor={slideLabel}
        listKey={`recitation:${browsed.id}`}
        onAirContentId={onAirContentId}
        onAirMark={onAirMark}
        onSelect={onSelect}
        selectedContentId={selectedContentId}
        slides={browsed.slides}
      />
    </>
  )
}

function slideLabel(slide: ContentItem): string {
  const number = Number(slide.sequence?.sortKey)

  return Number.isFinite(number) && number > 0 ? String(number) : slide.title
}

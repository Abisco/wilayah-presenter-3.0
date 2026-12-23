import type { ReactNode } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { getNoticeRowLabel } from '../services'
import type { LibraryBrowseProps } from './library-browse-types'
import { LibrarySlideList } from './library-slide-list'

export interface LibraryNoticesBrowseProps extends LibraryBrowseProps {
  /** The notice editor. It stays mounted while the tab is hidden, so a draft survives a tab switch. */
  editor: ReactNode
  /** Why nothing is saved, when saving is off; empty when saving works and nothing is saved yet. */
  saveUnavailableMessage: string
  savedNotices: readonly ContentItem[]
}

/**
 * Saved notices as a list of slides (a click only selects, like every other tab) with the
 * notice editor below. The editor owns its own draft, Present now and Add to Queue.
 */
export function LibraryNoticesBrowse({
  editor,
  onAirContentId,
  onAirMark,
  onSelect,
  saveUnavailableMessage,
  savedNotices,
  selectedContentId,
}: LibraryNoticesBrowseProps) {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pr-0.5"
      data-library-notices="true"
    >
      <section
        aria-label="New notice"
        className="shrink-0 rounded-panel border border-line bg-surface p-2.5"
        data-library-notice-editor="true"
      >
        {editor}
      </section>
      <section aria-label="Saved notices" className="grid shrink-0 gap-1">
        <h3 className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Saved notices
        </h3>
        {savedNotices.length > 0 ? (
          <div className="flex max-h-32 min-h-0 flex-col" data-library-notice-list="true">
            <LibrarySlideList
              ariaLabel="Saved notices"
              labelFor={getNoticeRowLabel}
              listKey="notices"
              onAirContentId={onAirContentId}
              onAirMark={onAirMark}
              onSelect={onSelect}
              selectedContentId={selectedContentId}
              slides={savedNotices}
            />
          </div>
        ) : (
          <p
            className="px-1 text-xs text-muted"
            data-library-notices-state="empty"
            role="status"
          >
            {saveUnavailableMessage
              ? `Nothing to list. ${saveUnavailableMessage}`
              : 'No saved notices yet. A notice you present or add to the Queue is saved here.'}
          </p>
        )}
      </section>
    </div>
  )
}

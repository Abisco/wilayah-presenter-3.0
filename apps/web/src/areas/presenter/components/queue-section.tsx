import type { MouseEvent, RefObject } from 'react'

import type { UsePresenterSessionResult } from '../hooks'
import { shouldMovePresentFocus } from '../services'
import { QueuePanel } from './queue-panel'

/** The Queue wired to the session: what each control selects, presents and focuses. */
export function QueueSection({
  presentButtonRef,
  presenter,
}: {
  presentButtonRef: RefObject<HTMLButtonElement | null>
  presenter: UsePresenterSessionResult
}) {
  const focusPresent = () => presentButtonRef.current?.focus({ preventScroll: true })

  return (
    <QueuePanel
      activeIndex={presenter.state.activeIndex}
      arrowsFollowQueue={presenter.state.mode === 'playlist'}
      blanked={presenter.state.blanked}
      onAirEntryId={presenter.state.live?.queueEntryId ?? null}
      onRemove={presenter.removeEntry}
      onSelect={(index, event: MouseEvent<HTMLElement>) => {
        presenter.selectEntry(index)
        if (shouldMovePresentFocus(event)) {
          focusPresent()
        }
      }}
      onStart={() => {
        presenter.startQueue()
        // Always, not only after a pointer click: a later Enter must present, never press
        // Start again.
        focusPresent()
      }}
      queue={presenter.state.queue}
      startBlock={presenter.startBlock}
    />
  )
}

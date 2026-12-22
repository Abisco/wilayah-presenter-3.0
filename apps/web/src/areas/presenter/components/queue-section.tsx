import type { MouseEvent, RefObject } from 'react'

import type { UsePresenterSessionResult } from '../hooks'
import { shouldMovePresentFocus } from '../services'
import { QueuePanel } from './queue-panel'
import { QueueStartBar } from './queue-start-bar'

// Start always hands focus to Present: a later Enter must present, never press Start again.
function startAndFocusPresent(
  presenter: UsePresenterSessionResult,
  presentButtonRef: RefObject<HTMLButtonElement | null>,
): void {
  presenter.startQueue()
  presentButtonRef.current?.focus({ preventScroll: true })
}

/** The compact Start bar for the stage, shown where the Queue is far below it. */
export function QueueStartBarSection({
  presentButtonRef,
  presenter,
}: {
  presentButtonRef: RefObject<HTMLButtonElement | null>
  presenter: UsePresenterSessionResult
}) {
  return (
    <QueueStartBar
      onStart={() => startAndFocusPresent(presenter, presentButtonRef)}
      queueCount={presenter.state.queue.length}
      startBlock={presenter.startBlock}
    />
  )
}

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
      onStart={() => startAndFocusPresent(presenter, presentButtonRef)}
      queue={presenter.state.queue}
      startBlock={presenter.startBlock}
    />
  )
}

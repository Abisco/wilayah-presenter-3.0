import type { OnAirState } from '../services'
import { EditedMarker } from './edited-marker'

const dotClassNames: Record<OnAirState, string> = {
  blank: 'bg-red',
  // Hollow, so "nothing yet" never looks like the green of a live hall.
  empty: 'border-2 border-muted',
  live: 'bg-green',
}

function getVisibleText(state: OnAirState, title: string): string {
  switch (state) {
    case 'blank':
      return 'On air: Blank'
    case 'empty':
      return 'Nothing on air yet'
    case 'live':
      return `On air: ${title}`
  }
}

// What a screen reader hears when the state changes; it never depends on the slide title.
const announcements: Record<OnAirState, string> = {
  blank: 'Output is blank',
  empty: 'Nothing is on air',
  live: 'Output is live',
}

export function OnAirStatus({
  edited = false,
  state,
  title,
}: {
  edited?: boolean
  state: OnAirState
  title: string
}) {
  return (
    <p
      data-on-air-state={state}
      className={[
        'mb-0.5 flex min-w-0 items-start gap-1.5 text-xs font-bold uppercase',
        state === 'blank' ? 'text-red' : 'text-muted',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={['mt-1 size-2 shrink-0 rounded-full', dotClassNames[state]].join(' ')}
      />
      <span className="line-clamp-2 min-w-0 break-words" data-on-air-label="true">
        {getVisibleText(state, title)}
        {edited ? <EditedMarker scope="on-air" /> : null}
      </span>
      {/* Only state transitions are announced, not every slide change. */}
      <span className="sr-only" role="status">
        {announcements[state]}
      </span>
    </p>
  )
}

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { QueuePanel } from './queue-panel'
import type { QueuePanelProps } from './queue-panel'
import type { PresenterQueueEntry } from '../services'

const noop = () => undefined

const queue: readonly PresenterQueueEntry[] = [
  {
    id: 'queue:1',
    contentId: 'quran:2:255',
    contentKind: 'quran_verse',
    title: 'Al-Baqarah 2:255',
    sourceLabel: "Qur'an 2:255",
  },
  {
    id: 'queue:2',
    contentId: 'announcement:parking',
    contentKind: 'announcement',
    title: 'Parking notice',
    sourceLabel: 'Manual local entry',
  },
]

function render(props: Partial<QueuePanelProps> = {}) {
  return renderToStaticMarkup(
    <QueuePanel
      activeIndex={-1}
      arrowsFollowQueue={false}
      blanked={false}
      onAirEntryId={null}
      onRemove={noop}
      onSelect={noop}
      onStart={noop}
      queue={queue}
      startBlock={null}
      {...props}
    />,
  )
}

describe('queue panel', () => {
  it('disables Start with a visible reason when the Queue is empty', () => {
    const html = render({ queue: [], startBlock: 'empty' })

    expect(html).toMatch(/<button[^>]*data-queue-start[^>]*disabled/)
    expect(html).toContain('The Queue is empty.')
    expect(html).toMatch(/aria-describedby="([^"]+)"[\s\S]*id="\1"/)
  })

  it('says the first slide could not be loaded, and what to do, once loading stalls', () => {
    const html = render({ startBlock: 'failed' })

    expect(html).toMatch(/<button[^>]*data-queue-start[^>]*disabled/)
    expect(html).toContain('could not be loaded. Remove row 1 to continue')
    expect(html).toContain('role="alert"')
    expect(render({ startBlock: 'loading' })).toContain('Loading the first slide')
  })

  it('enables Start once the Queue has a row', () => {
    const html = render()

    expect(html).not.toMatch(/<button[^>]*data-queue-start[^>]*disabled/)
    expect(html).toContain('Select the first row and put it on air')
  })

  it('says which list the arrows follow', () => {
    expect(render()).toContain('data-arrows-follow="library"')
    expect(render({ activeIndex: 1, arrowsFollowQueue: true })).toContain(
      'data-arrows-follow="queue"',
    )
  })

  it('marks only the row the arrows continue from, and only while they follow the Queue', () => {
    const following = render({ activeIndex: 1, arrowsFollowQueue: true })
    const library = render({ activeIndex: 1, arrowsFollowQueue: false })

    expect(following.match(/data-queue-row-following="true"/g)).toHaveLength(1)
    expect(following).toMatch(/data-queue-row="2" data-queue-row-following="true"/)
    expect(library).not.toContain('data-queue-row-following')
  })

  it('shows the on-air row, and Blank in its place while the hall is blanked', () => {
    expect(render({ onAirEntryId: 'queue:2' })).toContain('On air')
    const blanked = render({ blanked: true, onAirEntryId: 'queue:2' })

    expect(blanked).toContain('Blank')
    expect(blanked).not.toContain('>On air<')
  })

  it('names every row control, and says that picking a row only previews', () => {
    const html = render()

    expect(html).toContain('aria-label="Remove Parking notice from the Queue"')
    expect(html).toContain('Preview only: nothing goes on air until you present it')
  })
})

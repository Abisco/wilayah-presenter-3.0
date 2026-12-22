import { describe, expect, it } from 'vitest'

import { createManualCountdownTimerSpec, createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getLiveReference,
  getOnAirDetail,
  getOnAirState,
  getOnAirTitle,
  isOnAirLoading,
  onAirLoadingWarning,
  getSelectedDisplaySettings,
  isSelectionOnAir,
  present,
  presentContent,
  resolveSelectedOutputLook,
  select,
  selectContent,
  step,
  toggleBlank,
} from './index'
import type {
  PresenterSessionAction,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './index'

const navigation: PresenterSourceNavigation = {
  getNextContentId: (contentId) => `${contentId}+1`,
  getPreviousContentId: (contentId) => `${contentId}-1`,
}
const atTheEnd: PresenterSourceNavigation = {
  getNextContentId: (contentId) => contentId,
  getPreviousContentId: (contentId) => contentId,
}

function announcement(id: string, timerSeconds?: number): ContentItem {
  return {
    id,
    kind: 'announcement',
    title: id,
    segments: [
      createTextSegment({
        id: `${id}:primary`,
        role: 'primary',
        text: id,
        language: 'en',
      }),
    ],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T18:00:00.000Z',
    updatedAt: '2026-06-26T18:00:00.000Z',
    ...(timerSeconds
      ? {
          announcementTimer: createManualCountdownTimerSpec({
            label: 'Maghrib in:',
            durationSeconds: timerSeconds,
          }),
        }
      : {}),
  }
}

const timer = announcement('announcement:timer', 600)
const notice = announcement('announcement:notice')
const library = new Map([timer, notice].map((item) => [item.id, item]))
const noon = new Date('2026-06-26T12:00:00.000Z')
const laterNoon = new Date('2026-06-26T12:05:00.000Z')

function apply(
  state: PresenterSessionState,
  action: PresenterSessionAction,
): PresenterSessionState {
  return applyPresenterSessionAction(
    state,
    action,
    (contentId, snapshot) =>
      (snapshot?.id === contentId ? snapshot : library.get(contentId)) ?? null,
  )
}

function onAirAt(contentId: string): PresenterSessionState {
  return present(select(createPresenterSessionState(), { kind: 'source', contentId }))
}

describe('isSelectionOnAir', () => {
  const queued = addQueueEntry(
    addQueueEntry(
      createPresenterSessionState(),
      createQueueEntryFromContent(notice, { id: 'queue:a', outputLookOverride: 'full' }),
    ),
    createQueueEntryFromContent(notice, { id: 'queue:b' }),
  )

  it('is true only when the hall shows the selected content and is not blanked', () => {
    const onAir = onAirAt('quran:2:255')

    expect(isSelectionOnAir(onAir)).toBe(true)
    expect(
      isSelectionOnAir(select(onAir, { kind: 'source', contentId: 'quran:2:256' })),
    ).toBe(false)
    expect(isSelectionOnAir(toggleBlank(onAir))).toBe(false)
    expect(isSelectionOnAir({ ...onAir, live: null })).toBe(false)
  })

  it('treats another queue row for the same content as not on air', () => {
    const rowA = present(select(queued, { kind: 'queue', index: 0 }))

    expect(isSelectionOnAir(rowA)).toBe(true)
    expect(isSelectionOnAir(select(rowA, { kind: 'queue', index: 1 }))).toBe(false)
  })

  it('treats a present-now item selected from the queue as not on air', () => {
    const presentedNow = presentContent(queued, notice, {
      outputLookOverride: 'alert-banner',
    })

    expect(isSelectionOnAir(presentedNow)).toBe(true)
    expect(isSelectionOnAir(select(presentedNow, { kind: 'queue', index: 0 }))).toBe(
      false,
    )
  })
})

describe('a step with nowhere to go', () => {
  it('leaves the hall on what it shows while another slide is only selected', () => {
    const browsing = select(onAirAt('quran:2:255'), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(step(browsing, 'next', atTheEnd)).toBe(browsing)
    expect(step(browsing, 'previous', atTheEnd)).toBe(browsing)
  })
})

describe('hydrated steps land on the selection, not the hall', () => {
  const landing = (state: PresenterSessionState) =>
    apply(state, {
      type: 'step-to-hydrated-source',
      fromContentId: state.browseContentId,
      contentId: 'quran:2:256',
      blankedAtRequest: false,
      liveAtRequest: getLiveReference(state),
    })

  it('carries live when something else is on air', () => {
    const browsing = select(onAirAt('quran:36:1'), {
      kind: 'source',
      contentId: 'quran:2:255',
    })
    const landed = landing(browsing)

    expect(landed.selectedContentId).toBe('quran:2:256')
    expect(landed.live?.contentId).toBe('quran:2:256')
  })

  it('only moves the selection when nothing is on air', () => {
    const landed = landing({
      ...select(createPresenterSessionState(), {
        kind: 'source',
        contentId: 'quran:2:255',
      }),
      live: null,
    })

    expect(landed.selectedContentId).toBe('quran:2:256')
    expect(landed.live).toBeNull()
  })

  it('is dropped once the operator selected somewhere else while it was loading', () => {
    const browsing = select(onAirAt('quran:36:1'), {
      kind: 'source',
      contentId: 'quran:2:255',
    })
    const moved = select(browsing, { kind: 'source', contentId: 'quran:112:1' })

    expect(
      apply(moved, {
        type: 'step-to-hydrated-source',
        fromContentId: 'quran:2:255',
        contentId: 'quran:2:256',
        blankedAtRequest: false,
        liveAtRequest: getLiveReference(browsing),
      }),
    ).toBe(moved)
  })
})

describe('timers start when their content goes on air', () => {
  const startedAt = (content: ContentItem | undefined) =>
    content?.announcementTimer && 'startedAt' in content.announcementTimer
      ? content.announcementTimer.startedAt
      : undefined

  it('does not start a timer when it is selected', () => {
    const selected = selectContent(createPresenterSessionState(), timer, noon)

    expect(selected.selectedContentId).toBe(timer.id)
    expect(startedAt(selected.activeContentSnapshot)).toBeUndefined()
    expect(selected.live?.contentId).toBe('quran:1:1')
  })

  it('does not start a timer selected from the queue or by changing mode', () => {
    const queued = addQueueEntry(
      createPresenterSessionState(),
      createQueueEntryFromContent(timer, { id: 'queue:timer' }),
    )
    const selected = apply(queued, { type: 'select-entry', index: 0 })

    expect(startedAt(selected.activeContentSnapshot)).toBeUndefined()
    expect(
      startedAt(
        apply(queued, { type: 'set-mode', mode: 'playlist' }).activeContentSnapshot,
      ),
    ).toBeUndefined()
  })

  it('starts the timer when the selection is presented, and shows it running in both places', () => {
    const selected = selectContent(createPresenterSessionState(), timer, noon)
    const presented = apply(selected, { type: 'present-selection' })

    expect(startedAt(presented.live?.contentSnapshot)).toBeDefined()
    expect(presented.activeContentSnapshot).toBe(presented.live?.contentSnapshot)
  })

  it('starts the timer when presenting content now, and restarts it on a second Present now', () => {
    const first = presentContent(createPresenterSessionState(), timer, {}, noon)
    const second = presentContent(first, timer, {}, laterNoon)

    expect(startedAt(first.live?.contentSnapshot)).toBe('2026-06-26T12:00:00.000Z')
    expect(startedAt(second.live?.contentSnapshot)).toBe('2026-06-26T12:05:00.000Z')
  })

  it('starts a queued timer when a step carries live onto it', () => {
    const queued = [notice, timer].reduce(
      (state, item) =>
        addQueueEntry(
          state,
          createQueueEntryFromContent(item, { id: `queue:${item.id}` }),
        ),
      createPresenterSessionState(),
    )
    const onNotice = apply(apply(queued, { type: 'select-entry', index: 0 }), {
      type: 'present-selection',
    })

    expect(startedAt(onNotice.live?.contentSnapshot)).toBeUndefined()

    const stepped = apply(onNotice, { type: 'step', direction: 'next', navigation })

    expect(stepped.live?.contentId).toBe(timer.id)
    expect(startedAt(stepped.live?.contentSnapshot)).toBeDefined()
  })

  it('keeps the on-air timer running while the operator browses away and back', () => {
    const running = presentContent(createPresenterSessionState(), timer, {}, noon)
    const away = apply(running, { type: 'select-content', content: notice })
    const back = apply(away, { type: 'select-content', content: timer })

    expect(away.live?.contentSnapshot).toBe(running.live?.contentSnapshot)
    expect(back.live?.contentSnapshot).toBe(running.live?.contentSnapshot)
    expect(back.activeContentSnapshot).toBe(back.live?.contentSnapshot)
    expect(apply(back, { type: 'present-selection' })).toBe(back)
  })

  it('shows a selected timer that is not on air as idle, beside the running one', () => {
    const otherTimer = { ...timer, id: 'announcement:timer-two' }
    const running = presentContent(createPresenterSessionState(), timer, {}, noon)
    const selected = apply(running, { type: 'select-content', content: otherTimer })

    expect(startedAt(selected.live?.contentSnapshot)).toBeDefined()
    expect(startedAt(selected.activeContentSnapshot)).toBeUndefined()
  })
})

describe('what the stage previews', () => {
  const queued = addQueueEntry(
    createPresenterSessionState(),
    createQueueEntryFromContent(notice, {
      id: 'queue:alert',
      outputLookOverride: 'alert-banner',
    }),
  )

  it('previews the operator layout for a plain selection', () => {
    const state = select(onAirAt('quran:2:255'), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(resolveSelectedOutputLook(state)).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
    expect(getSelectedDisplaySettings(state)).toBe(state.display)
  })

  it('previews the look a selected queue row would go on air with', () => {
    const onAirQuran = { ...queued, live: onAirAt('quran:2:255').live }
    const state = select(onAirQuran, { kind: 'queue', index: 0 })

    expect(resolveSelectedOutputLook(state)).toEqual({
      look: 'alert-banner',
      source: 'playlist-entry',
    })
    expect(getSelectedDisplaySettings(state).outputLook).toBe('alert-banner')
  })

  it('previews exactly the on-air look when the selection is what is on air', () => {
    const presented = presentContent(queued, notice, { outputLookOverride: 'full' })

    expect(resolveSelectedOutputLook(presented)).toEqual({
      look: 'full',
      source: 'present-now',
    })
  })
})

describe('on-air labels', () => {
  const state = onAirAt('quran:2:255')

  it('tells nothing on air apart from content still loading', () => {
    expect(getOnAirTitle({ blanked: false, live: null, liveContent: null })).toBe(
      'Nothing yet',
    )
    expect(getOnAirTitle({ blanked: false, live: state.live, liveContent: null })).toBe(
      'Loading',
    )
    expect(getOnAirTitle({ blanked: false, live: state.live, liveContent: notice })).toBe(
      notice.title,
    )
  })

  it('explains a blank before anything else', () => {
    expect(getOnAirDetail({ blanked: true, live: null, liveContent: null })).toMatch(
      /background only/,
    )
    expect(getOnAirDetail({ blanked: false, live: null, liveContent: null })).toMatch(
      /Nothing has been presented/,
    )
    expect(
      getOnAirDetail({ blanked: false, live: state.live, liveContent: notice }),
    ).toBe(notice.source.label)
  })

  it('names the three on-air states, blank first', () => {
    expect(getOnAirState({ blanked: false, live: null })).toBe('empty')
    expect(getOnAirState({ blanked: false, live: state.live })).toBe('live')
    expect(getOnAirState({ blanked: true, live: state.live })).toBe('blank')
    expect(getOnAirState({ blanked: true, live: null })).toBe('blank')
  })

  it('knows when what is on air has no content yet', () => {
    expect(isOnAirLoading({ live: state.live, liveContent: null })).toBe(true)
    expect(isOnAirLoading({ live: state.live, liveContent: notice })).toBe(false)
    expect(isOnAirLoading({ live: null, liveContent: null })).toBe(false)
  })

  it('warns only once loading has stalled, and never while blank', () => {
    const loading = { blanked: false, live: state.live, liveContent: null }

    expect(getOnAirDetail(loading)).toBe('Content is still loading')
    expect(getOnAirDetail({ ...loading, loadingStalled: true })).toBe(onAirLoadingWarning)
    expect(getOnAirDetail({ ...loading, blanked: true, loadingStalled: true })).toMatch(
      /background only/,
    )
  })
})

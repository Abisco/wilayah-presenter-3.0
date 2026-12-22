import type { ContentItem } from '@wilayah/domain'

import type { PresenterLivePointer } from './presenter-state'

interface OnAirLabelInput {
  blanked: boolean
  live: PresenterLivePointer | null
  liveContent: ContentItem | null
}

/** Nothing on air, and on air but still hydrating, are different things to tell the operator. */
export function getOnAirTitle({ live, liveContent }: OnAirLabelInput): string {
  if (!live) {
    return 'Nothing yet'
  }

  return liveContent?.title ?? 'Loading'
}

export function getOnAirDetail({ blanked, live, liveContent }: OnAirLabelInput): string {
  if (blanked) {
    return 'The output shows its background only'
  }

  if (!live) {
    return 'Nothing has been presented yet'
  }

  return liveContent?.source.label ?? 'Content is still loading'
}

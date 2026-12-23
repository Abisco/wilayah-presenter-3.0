import type { ContentItem } from '@wilayah/domain'

import type { PresenterLivePointer } from './presenter-state'

interface OnAirLabelInput {
  blanked: boolean
  contentFailed?: boolean
  live: PresenterLivePointer | null
  liveContent: ContentItem | null
}

/** The three things the on-air status can mean, so colour never has to carry them alone. */
export type OnAirState = 'blank' | 'empty' | 'live'

export function getOnAirState({
  blanked,
  live,
}: Pick<OnAirLabelInput, 'blanked' | 'live'>): OnAirState {
  if (blanked) {
    return 'blank'
  }

  return live ? 'live' : 'empty'
}

/** On air, but the content behind it has not been fetched, so /output shows its background only. */
export function isOnAirLoading({
  live,
  liveContent,
}: Pick<OnAirLabelInput, 'live' | 'liveContent'>): boolean {
  return live !== null && liveContent === null
}

/** What the console status row shows, so the hook that builds it and the row agree. */
export interface ConsoleStatusView {
  /** The library text failed to load; an unresolved slide will not arrive by waiting. */
  contentFailed?: boolean
  liveDetail: string
  liveEdited?: boolean
  liveTitle: string
  onAirState: OnAirState
  selectedEdited?: boolean
  selectedTitle: string
  selectionOnAir: boolean
  selectionElsewhereNote?: string | null
  /** Why Present would do nothing, or null when it can run. */
  presentBlock?: string | null
  /** Set when the on-air item has stayed unresolved too long; the hall may be showing nothing. */
  liveWarning?: string | null
}

/** How long a loading on-air item may go unresolved before the console says so. */
export const onAirLoadingWarningDelayMs = 3000

export const onAirLoadingWarning = 'Hall shows background only.'

/** Nothing on air, and on air but still hydrating, are different things to tell the operator. */
export function getOnAirTitle({
  contentFailed = false,
  live,
  liveContent,
}: OnAirLabelInput): string {
  if (!live) {
    return 'Nothing yet'
  }

  return liveContent?.title ?? unresolvedTitle(contentFailed)
}

export function getSelectedTitle(
  selectedContent: ContentItem | null,
  contentFailed: boolean,
): string {
  return selectedContent?.title ?? unresolvedTitle(contentFailed)
}

export const quranNotLoadedPresentBlock = 'Quran text not loaded. Retry from the Library.'

/** A Quran slide whose text failed to load cannot go on air: the hall would show a background only. */
export function getPresentBlock(
  selectedContentId: string | null,
  selectedContent: ContentItem | null,
  contentFailed: boolean,
  deckBlock: string | null = null,
): string | null {
  if (deckBlock) {
    return deckBlock
  }

  return contentFailed && !selectedContent && selectedContentId?.startsWith('quran:')
    ? quranNotLoadedPresentBlock
    : null
}

function unresolvedTitle(contentFailed: boolean): string {
  return contentFailed ? 'Not loaded' : 'Loading'
}

export function getOnAirDetail({
  blanked,
  contentFailed = false,
  live,
  liveContent,
  loadingStalled = false,
}: OnAirLabelInput & { loadingStalled?: boolean }): string {
  if (blanked) {
    return 'The output shows its background only'
  }

  if (!live) {
    return 'Nothing has been presented yet'
  }

  if (!liveContent && contentFailed) {
    return 'The text failed to load; the hall shows its background only'
  }

  if (!liveContent) {
    return loadingStalled ? onAirLoadingWarning : 'Content is still loading'
  }

  return liveContent.source.label
}

import { useMemo } from 'react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import { getDeckSelectionBlockReason } from '../../deck-builder/services'
import {
  getOnAirDetail,
  getOnAirState,
  getOnAirTitle,
  getPresentBlock,
  getSelectedTitle,
  getSelectionElsewhereNote,
  hasPresentationEdit,
  isOnAirLoading,
  onAirLoadingWarning,
  onAirLoadingWarningDelayMs,
} from '../services'
import type { ConsoleStatusView } from '../services'
import { useStalledKey } from './use-stalled-key'
import type { UsePresenterSessionResult } from './use-presenter-session'

/**
 * The console status row for the current session. An on-air item that stays unresolved
 * past the delay raises a warning here, never on /output, which stays background only.
 */
export function useConsoleStatus(
  presenter: UsePresenterSessionResult,
  contentFailed = false,
): ConsoleStatusView {
  const { blanked, live } = presenter.state
  const labelInput = { blanked, contentFailed, live, liveContent: presenter.liveContent }
  const loadingKey =
    !blanked && live && isOnAirLoading(labelInput) ? live.contentId : null
  const loadingStalled = useStalledKey(loadingKey, onAirLoadingWarningDelayMs)
  const storage = useMemo(() => getBrowserStorage(), [])
  const deckBlock = getDeckSelectionBlockReason(storage, presenter.selectedContent)

  return {
    contentFailed,
    liveDetail: getOnAirDetail({ ...labelInput, loadingStalled }),
    liveEdited: !blanked && hasPresentationEdit(presenter.liveContent),
    liveTitle: getOnAirTitle(labelInput),
    liveWarning: loadingStalled ? onAirLoadingWarning : null,
    onAirState: getOnAirState(labelInput),
    presentBlock: getPresentBlock(
      presenter.state.selectedContentId,
      presenter.selectedContent,
      contentFailed,
      deckBlock,
    ),
    selectedEdited: hasPresentationEdit(presenter.selectedContent),
    selectedTitle: getSelectedTitle(presenter.selectedContent, contentFailed),
    selectionElsewhereNote: getSelectionElsewhereNote(presenter.state),
    selectionOnAir: presenter.selectionOnAir,
  }
}

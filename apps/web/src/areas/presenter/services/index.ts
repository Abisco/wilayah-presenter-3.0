export {
  getOnAirPresenterState,
  getSelectedDisplaySettings,
  keepOnAirLook,
  resolveOnAirOutputLook,
  resolveSelectedOutputLook,
  setOperatorOutputLook,
} from './output-look-resolution'
export type {
  OnAirOutputLook,
  OutputLookSource,
  PresentNowOptions,
} from './output-look-resolution'
export {
  applyContentEdit,
  applyContentSnapshots,
  presentContent,
  selectContent,
} from './presenter-content-snapshots'
export {
  getOnAirDetail,
  getOnAirState,
  getOnAirTitle,
  getPresentBlock,
  getSelectedTitle,
  isOnAirLoading,
  onAirLoadingWarning,
  onAirLoadingWarningDelayMs,
} from './on-air-labels'
export { getSelectionElsewhereNote } from './selection-elsewhere-note'
export type { ConsoleStatusView, OnAirState } from './on-air-labels'
export {
  operatorHelpDetailSections,
  operatorHelpQuickStartSteps,
} from './operator-help-content'
export { shouldMovePresentFocus } from './present-focus'
export { hasPresentationEdit, isEditedReligiousContent } from './presentation-edit'
export {
  getPresenterContentItem,
  getPresenterNavigationItems,
  mergeHydratedPresenterContentItems,
} from './hydrated-content-cache'
export { keepStalledKey } from './stalled-key'
export { getPreparedTextTarget } from './prepared-text-target'
export type { PreparedTextTarget } from './prepared-text-target'
export { applyPresenterSessionAction } from './presenter-session-actions'
export type { PresenterSessionAction } from './presenter-session-actions'
export {
  blank,
  carryLive,
  getLivePresenterView,
  getLiveReference,
  isSelectionOnAir,
  present,
  removeEntryKeepingLive,
  select,
  step,
  toggleBlank,
  unblank,
} from './presenter-live'
export type {
  PresenterLiveReference,
  PresenterSelectTarget,
  PresenterStepDirection,
} from './presenter-live'
export {
  addQueueEntry,
  createLivePointerFromSelection,
  createPresenterSessionState,
  createQueueEntryFromContent,
  createQueueEntryId,
  defaultPresenterDisplaySettings,
  emptyPresenterSessionState,
  getActivePlaylistEntry,
  getActiveQueueEntry,
  getTextMaxFontSize,
  goToNextPresenterItem,
  goToNextQueueItem,
  goToPreviousPresenterItem,
  goToPreviousQueueItem,
  isContentKind,
  isOutputLookKind,
  moveQueueEntry,
  removeQueueEntry,
  selectQueueIndex,
  selectSourceBrowseContent,
  selectTemporaryContent,
  setPresenterFollowRoomInvite,
  stepTextMaxFontSize,
  textMaxFontSizeRangePx,
  updatePresenterDisplaySettings,
  withoutActiveContentSnapshot,
} from './presenter-state'
export {
  getQueueNeighbourContent,
  getQueueNeighbourEntry,
} from './presenter-queue-neighbours'
export {
  getStartBlock,
  startBlockReasons,
  startBlockShortReasons,
} from './presenter-queue-start'
export type { StartBlock } from './presenter-queue-start'
export type { PresenterLiveGuard } from './presenter-live-guard'
export {
  defaultOutputViewport,
  outputViewportStorageKey,
  restoreOutputViewport,
  saveOutputViewport,
} from './output-viewport'
export type { OutputViewport } from './output-viewport'
export {
  fitText,
  getFittedFontSize,
  textFitAtMaximum,
  textFitFloorPx,
  textFitLastResortPx,
} from './text-fit'
export {
  getShowOnlyActions,
  getShowOnlyChange,
  getTextFitWarning,
} from './text-fit-warning'
export type {
  ShowOnlyActions,
  ShowOnlyActionsInput,
  TextFitAlert,
} from './text-fit-warning'
export type { TextFitElement, TextFitResult, TextFitStep } from './text-fit'
export {
  defaultQuranBrowseContentId,
  getChapterStartContentId,
  getNextQuranBrowseContentId,
  getPreviousQuranBrowseContentId,
} from './quran-navigation'
export {
  getNextSourceBrowseContentId,
  getPreviousSourceBrowseContentId,
  getSequentialSourceBrowseContentId,
} from './source-browse-navigation'
export type { SourceBrowseContentLibrary } from './source-browse-navigation'
export {
  buildFollowRoomPreviewStrip,
  buildPresenterPreviewStrip,
} from './presenter-preview-strip'
export { getLibraryTab, getLibraryTabForShortcut, libraryTabs } from './library-tabs'
export type {
  LibraryBrowse,
  LibraryTab,
  LibraryTabId,
  LibraryTabLookup,
} from './library-tabs'
export {
  getLibraryTabForContent,
  libraryTabStorageKey,
  resolveInitialLibraryTabId,
  storeLibraryTabId,
} from './library-tab-persistence'
export type { SelectedContentRef } from './library-tab-persistence'
export {
  getRecitationSetOfContentId,
  findDeckOfSet,
  groupRecitationSets,
  isCreatedSlideContentId,
  mergeById,
} from './library-recitations'
export type { RecitationSet } from './library-recitations'
export {
  browserOnlySaveLabel,
  browserOnlySetNotice,
  closeLibraryEditor,
  closedLibraryEditors,
  getBrowserOnlySaveMessage,
  getSearchResultAction,
  getLibraryEditorKey,
  getLibraryEditorTitle,
  openLibraryEditor,
  pickFocusTarget,
  shouldCloseEditorOnKey,
  toggleLibraryEditor,
} from './library-editor-state'
export type {
  FocusCandidate,
  LibraryEditorState,
  LibraryEditorTarget,
  SearchResultIntent,
} from './library-editor-state'
export { getLibraryEdgeView } from './library-edge-view'
export type {
  LibraryEdgeView,
  LibraryEdgeViewInput,
  SequenceLabels,
} from './library-edge-view'
export { getSequenceHeading } from './library-sequence-heading'
export { isInstructionContent } from './library-instruction'
export { getNoticeRowLabel, selectSavedNotices } from './library-notices'
export { getLibraryTabKeyDigit, resolveLibraryTabKey } from './library-tab-keys'
export type { LibraryTabKeyTarget } from './library-tab-keys'
export { looksLikeQuranReference } from './library-reference-hint'
export {
  formatSequentialContentId,
  getSequentialContentIdAt,
  parseSequentialContentId,
} from './sequential-content-id'
export {
  SparseSourceWindow,
  getSparseBounds,
  settleSparsePage,
} from './sparse-source-window'
export type {
  FetchSparseItem,
  SparseEdgeCheck,
  SparseEdgeStatus,
  SparseWindowSnapshot,
  SparseWindowStatus,
} from './sparse-source-window'
export {
  revealListItem,
  revealStripItem,
  revealedListScrollTop,
  revealedStripScrollLeft,
  scrollTopKeepingRow,
} from './list-scroll'
export type { ListRevealGeometry, StripRevealGeometry } from './list-scroll'
export { splitTextByQuery } from './library-search'
export type { QueryTextPart } from './library-search'
export { LibrarySearchRunner } from './library-search-runner'
export type {
  LibrarySearchHandlers,
  LibrarySearchSnapshot,
} from './library-search-runner'
export {
  clampLibraryHighlight,
  createLibrarySearchState,
  decideLibraryEnter,
  deriveLibrarySearchView,
  librarySearchReducer,
} from './library-search-state'
export type {
  LibraryEnterDecision,
  LibrarySearchAction,
  LibrarySearchState,
  LibrarySearchStatus,
  LibrarySearchView,
} from './library-search-state'
export {
  buildQuranSurahOptions,
  buildQuranSurahSlides,
  countLoadedQuranVerses,
  quranTotalVerses,
  getQuranSurahOfContentId,
} from './quran-library-slides'
export type { QuranSurahOption, QuranSurahSlides } from './quran-library-slides'
export type {
  PresenterPreviewStrip,
  PresenterPreviewStripItem,
} from './presenter-preview-strip'
export {
  applyPresenterHotkeyAction,
  doesTargetChainUseEnter,
  getPresenterHotkeyAction,
  isImeComposition,
  presenterHotkeyHelpGroups,
} from './presenter-hotkeys'
export {
  clearPresenterSessionState,
  parsePresenterSessionState,
  presenterSessionStorageKey,
  restorePresenterSessionState,
  savePresenterSessionState,
} from './presenter-persistence'
export {
  createPhaseOneQuranLibraryFromQuranData,
  getPhaseOneContentItem,
  parseQuranVerseSearchTerm,
  searchPhaseOneContent,
} from './phase-one-content'
export {
  rankPresenterSearchResults,
  searchLocalPresenterContent,
  searchPresenterContentLibrary,
} from './presenter-content-search'
export {
  buildPresenterContentPreviewText,
  getShortContentTitle,
  isRtlPreviewText,
  splitTitleReference,
} from './presenter-preview-text'
export {
  isCacheablePresenterContentItem,
  mergePresenterContentCacheItems,
  presenterContentCacheStorageKey,
  readPresenterContentCache,
  rememberPresenterContentCacheItems,
  writePresenterContentCache,
} from './presenter-content-cache'
export { createResilientPresenterCorpusLibrary } from './cloud-presenter-corpus-library'
export {
  getPresenterTemplateWorkId,
  resolvePresenterDisplayTemplate,
} from './presenter-display-template'
export {
  createBrowserPresenterBackgroundAssetCatalogRepository,
  getEffectivePresenterBackgroundAsset,
  getPresenterBackgroundAssetOptions,
  getSelectedPresenterBackgroundAsset,
} from './presenter-background-assets'
export {
  defaultOutputBackgroundColor,
  presenterBackgroundColorPresets,
} from './presenter-background-colors'
export { getFollowRoomStripLabel } from './follow-room-strip-label'
export { getOutputDocumentBackgroundColor } from './output-document-background'
export type { PresenterBackgroundColorPreset } from './presenter-background-colors'
export type {
  PresenterBackgroundAssetCatalogRepository,
  PresenterBackgroundAssetCatalogSetupResult,
  PresenterBackgroundAssetOption,
} from './presenter-background-assets'
export {
  countdownCompleteLabel,
  createLiveContentSnapshot,
  getCountdownTimerDisplay,
  getRemainingCountdownSeconds,
} from './manual-timer-live-content'
export {
  createFollowRoomPublishKey,
  createFollowRoomPublishInput,
  generateFollowRoomJoinCode,
  resolveFollowRoomPublishContent,
} from './follow-room-presenter-adapter'
export { createFollowRoomQrCodeSvgDataUrl } from './follow-room-qr-code'
export {
  createBrowserCloudCorpusLibrary,
  createBrowserCloudCorpusRepository,
  createSupabaseCorpusRepository,
  createSupabasePresenterCorpusLibrary,
} from './supabase-presenter-corpus-library'
export {
  createBrowserFollowRoomServices,
  createSupabaseFollowRoomServices,
} from './supabase-follow-room-services'
export { getDeckChorusTarget, isDeckChorusContent } from './deck-chorus-navigation'
export type { CreateResilientPresenterCorpusLibraryInput } from './cloud-presenter-corpus-library'
export type {
  FollowRoomServicesSetupResult,
  SupabaseFollowRoomServicesClient,
} from './supabase-follow-room-services'
export type { PresenterContentSearchLibrary } from './presenter-content-search'
export type { PresenterContentPreviewText } from './presenter-preview-text'
export type {
  CloudCorpusRepositorySetupResult,
  CloudCorpusSetupResult,
} from './supabase-presenter-corpus-library'
export type {
  PresenterHotkeyHelpGroup,
  PresenterHotkeyHelpItem,
  PresenterHotkeyAction,
  PresenterHotkeySurface,
  PresenterKeyboardDescriptor,
  PresenterKeyTargetShape,
} from './presenter-hotkeys'
export type { PhaseOneQuranLibrary } from './phase-one-content'
export type {
  PresenterSearchScope,
  PresenterSearchOptions,
  PresenterSearchResult,
} from './presenter-search'
export type {
  CreateFollowRoomPublishKeyInput,
  CreateFollowRoomPublishInputInput,
  GenerateFollowRoomJoinCodeInput,
} from './follow-room-presenter-adapter'
export type { CreateFollowRoomQrCodeSvgDataUrlInput } from './follow-room-qr-code'
export type {
  LanguageLayerGap,
  PresenterTextPlacementZone,
  PresenterDisplaySettings,
  PresenterFollowRoomInvite,
  PresenterFollowRoomInviteDisplayMode,
  PresenterLivePointer,
  PresenterMode,
  PresenterQueueEntry,
  PresenterSessionState,
  PresenterSourceNavigation,
  TextFitLanguage,
  TextPlacementScope,
} from './presenter-state'

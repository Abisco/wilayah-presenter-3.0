import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
  WheelEvent,
} from 'react'

import {
  builtInBackgroundAssets,
  builtInDisplayTemplateCatalog,
  builtInThemePresets,
  defaultPresentationHighlightColor,
} from '@wilayah/domain'
import type {
  BackgroundAsset,
  ContentItem,
  DisplayTemplateFamily,
  FollowRoomAudienceNavigationMode,
  OutputLookKind,
  PresentationTextMark,
  ResolvedDisplayTemplate,
  TextDirection,
  ThemePreset,
} from '@wilayah/domain'
import {
  buildPresentationFrame,
  defaultOutputLooks,
  type PresentationFrame,
} from '@wilayah/presenter'
import { Button, Panel, SectionHeading, TextField } from '@wilayah/ui/components'
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Copy,
  Eye,
  FilePlus2,
  Highlighter,
  ImageIcon,
  Italic,
  ListMusic,
  MessageSquareText,
  MonitorPlay,
  Moon,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Type,
  Underline,
  UserCircle,
  X,
} from 'lucide-react'

import { getBrowserStorage } from '../../lib/browser-storage'
import { createBrowserAnalytics, trackPresentationModeChanged } from '../analytics'
import { AccountPopover, useCloudAuth } from '../auth'
import {
  CustomContentPanel,
  useCloudCustomContentLibrary,
  useLocalCustomContentTemplates,
} from '../custom-content'
import type {
  CustomContentDraft,
  CustomContentDraftInput,
  CustomContentLibrarySaveOptions,
  CustomContentTemplate,
  CustomContentTemplateInput,
  CustomContentTemplateSaveOptions,
} from '../custom-content'
import { DeckBuilderPanel, useCloudDeckLibrary } from '../deck-builder'
import type { DeckBuilderSaveResult, DeckSetDraft } from '../deck-builder'
import {
  FeedbackDialog,
  collectFeedbackAppContext,
  createBrowserFeedbackNotificationProvider,
  createBrowserCloudFeedbackProvider,
  createFallbackFeedbackProvider,
  createFeedbackService,
  createLocalFeedbackProvider,
  createNotifyingFeedbackProvider,
} from '../feedback'
import {
  DisplayLanguageControls,
  FollowRoomInviteOverlay,
  OutputFrame,
  OutputPreviewFrame,
  PresentationTextControls,
  TextFitControls,
  getVisibleLines,
} from './components'
import {
  clearPresentationTextLayerMarks,
  togglePresentationTextLayerMark,
} from './components/presentation-text-controls-state'
import {
  useBackgroundAssetCatalog,
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import type { BackgroundAssetCatalogState } from './hooks'
import {
  rankPresenterSearchResults,
  searchLocalPresenterContent,
} from './services/presenter-content-search'
import type {
  LanguageLayerGap,
  PresenterDisplaySettings,
  PresenterFollowRoomInviteDisplayMode,
  PresenterPreviewStripItem,
  PresenterTextPlacementZone,
  PresenterSearchFilter,
  PresenterSearchResult,
  TextPlacementScope,
} from './services'
import {
  buildPresenterContentPreviewText,
  buildPresenterPreviewStrip,
  createBrowserFollowRoomServices,
  createFollowRoomPublishKey,
  createFollowRoomPublishInput,
  defaultPresenterDisplaySettings,
  generateFollowRoomJoinCode,
  getDeckChorusTarget,
  getEffectivePresenterBackgroundAsset,
  getPresenterBackgroundAssetOptions,
  isDeckChorusContent,
  presenterBackgroundColorPresets,
  presenterHotkeyHelpGroups,
  resolvePresenterDisplayTemplate,
  getSelectedPresenterBackgroundAsset,
} from './services'
import type { PresenterBackgroundAssetOption } from './services'

type OperatorTheme = 'light' | 'dark'
type AccountPrompt = 'default' | 'follow-room'
type ToolSectionId = 'playlist' | 'display' | 'recitations' | 'announcements'
type FollowRoomOperatorState =
  | {
      status: 'idle' | 'starting'
      audienceNavigationMode: FollowRoomAudienceNavigationMode
      error?: string
      message?: string
    }
  | {
      status: 'active' | 'publishing' | 'ending'
      audienceNavigationMode: FollowRoomAudienceNavigationMode
      expiresAt: string
      joinCode: string
      lastPublishedAt: string
      revision: number
      roomId: string
      error?: string
      message?: string
    }

const operatorThemeStorageKey = 'wilayah-presenter:v3:operator-theme'
const searchFilterOptions: ReadonlyArray<{
  label: string
  value: PresenterSearchFilter
}> = [
  { label: 'All sources', value: 'all' },
  { label: 'Quran', value: 'quran' },
  { label: 'Dua / Ziyarat', value: 'dua-ziyarat' },
  { label: 'Hadith', value: 'hadith' },
  { label: 'Created', value: 'created' },
]

const colorSwatches = [
  '#000000',
  '#111820',
  '#223344',
  '#2f2118',
  '#ffffff',
  '#f6e7bc',
  '#fff7c2',
  '#ffd166',
  '#bde0fe',
  '#c7f9cc',
  '#d9b8ff',
  '#f8b4b4',
]

const layoutCopy = {
  full: {
    title: 'Full',
    description: 'Dedicated slide for duas, ziyarat, and created sets.',
  },
  'presenter-left': {
    title: 'Presenter left',
    description: 'Text beside the speaker feed when the room needs both.',
  },
  'lower-third': {
    title: 'Lower third',
    description: 'Readable overlay for the live camera feed.',
  },
  'lower-third-left': {
    title: 'Lower left',
    description: 'Compact overlay that keeps faces clear.',
  },
  'transparent-key': {
    title: 'Keyable',
    description: 'Transparent output for OBS-style workflows.',
  },
  'alert-banner': {
    title: 'Alert',
    description: 'Short parking and room announcements.',
  },
} as const

const displayLayoutKinds = [
  'full',
  'lower-third',
  'transparent-key',
  'alert-banner',
] as const satisfies readonly OutputLookKind[]

const textPlacementScopeOptions: ReadonlyArray<{
  ariaLabel: string
  meta: string
  title: string
  value: TextPlacementScope
}> = [
  {
    ariaLabel: 'Apply text placement to English text',
    meta: 'Text',
    title: 'English',
    value: 'translation',
  },
  {
    ariaLabel: 'Apply text placement to Arabic text',
    meta: 'Source',
    title: 'Arabic',
    value: 'source',
  },
  {
    ariaLabel: 'Apply text placement to Arabic and English text',
    meta: 'All',
    title: 'Both',
    value: 'both',
  },
]

const textPlacementZoneOptions: ReadonlyArray<{
  ariaLabel: string
  meta: string
  title: string
  value: PresenterTextPlacementZone
}> = [
  {
    ariaLabel: 'Use automatic text placement',
    meta: 'Normal',
    title: 'Auto',
    value: 'auto',
  },
  {
    ariaLabel: 'Keep the lower right corner clear',
    meta: 'PiP',
    title: 'Lower right',
    value: 'camera-safe-lower-right',
  },
  {
    ariaLabel: 'Keep the lower left corner clear',
    meta: 'PiP',
    title: 'Lower left',
    value: 'camera-safe-lower-left',
  },
]

const languageLayerGapOptions: ReadonlyArray<{
  ariaLabel: string
  meta: string
  title: string
  value: LanguageLayerGap
}> = [
  {
    ariaLabel: 'Use small Arabic and English spacing',
    meta: 'Tight',
    title: 'Small',
    value: 'small',
  },
  {
    ariaLabel: 'Use normal Arabic and English spacing',
    meta: 'Default',
    title: 'Normal',
    value: 'normal',
  },
  {
    ariaLabel: 'Use wider Arabic and English spacing',
    meta: 'More',
    title: 'Wide',
    value: 'wide',
  },
  {
    ariaLabel: 'Use very wide Arabic and English spacing',
    meta: 'Most',
    title: 'Very wide',
    value: 'very-wide',
  },
]

const builtInThemeById = new Map(builtInThemePresets.map((theme) => [theme.id, theme]))
const builtInBackgroundAssetById = new Map(
  builtInBackgroundAssets.map((asset) => [asset.id, asset]),
)
const emptyBackgroundAssetCatalog = {
  assets: [],
  recommendationRules: [],
} as const

const searchResultInteraction: {
  closePopoverAfterAddToPlaylist: boolean
} = {
  closePopoverAfterAddToPlaylist: true,
}
const previewStripPageSize = 12
const searchInputDebounceMs = 220
const followRoomAutoPublishDebounceMs = 350
const initialPreviewStripWindow = {
  afterCount: 10,
  beforeCount: 8,
}
const followRoomExpiryHours = 4

export interface PresenterAppProps {
  backgroundAssetCatalogOverride?: BackgroundAssetCatalogState | undefined
}

const operatorHelpQuickStartSteps = [
  'Search for the ayah, dua, ziyarat, recitation, or note.',
  'Check Preview, then choose Browse or Playlist.',
  'Open Present, then use Next and Previous.',
] as const

const operatorHelpDetailSections: ReadonlyArray<{
  title: string
  summary: string
  items: ReadonlyArray<{
    title: string
    description: string
  }>
}> = [
  {
    title: 'Find and choose content',
    summary: 'Search, Preview, Browse, and Playlist.',
    items: [
      {
        title: 'Search',
        description:
          'Type a reference, title, or words from the text. Use filters when you already know the source.',
      },
      {
        title: 'Preview',
        description:
          'Preview can zoom into the current text for reading or show the exact full output frame.',
      },
      {
        title: 'Browse',
        description:
          'Use Browse when you want Next and Previous to follow the current source in order.',
      },
      {
        title: 'Playlist',
        description:
          'Use Playlist when tonight needs a prepared order across different sources or custom slides.',
      },
    ],
  },
  {
    title: 'Present and share',
    summary: 'Projector output and Follow rooms.',
    items: [
      {
        title: 'Present',
        description:
          'Present opens the separate output window for the projector, stream, or room display.',
      },
      {
        title: 'Follow',
        description:
          'When Follow is available, sign in to start a room and show a code or QR card for personal devices.',
      },
      {
        title: 'Operator control',
        description:
          'Browse, Playlist, Display, and Next stay under your control while the room follows along.',
      },
    ],
  },
  {
    title: 'Advanced display',
    summary: 'Style, layout, backgrounds, colors, and text fit.',
    items: [
      {
        title: 'Visual style and background',
        description:
          'Choose the overall look for the output. Backgrounds and styles change the room display, not the operator controls.',
      },
      {
        title: 'Layout',
        description:
          'Pick the output shape that fits the screen, stream, or lower-third use case.',
      },
      {
        title: 'Text fit',
        description:
          'Auto resize keeps oversized text inside the selected layout. Advanced text controls let you tune Arabic and translation sizes.',
      },
      {
        title: 'Arabic and Translation',
        description:
          'Hide either text layer when the room needs a simpler view or only one language.',
      },
      {
        title: 'Prepared text',
        description:
          'Style or locally adjust the current slide text without changing the source record.',
      },
      {
        title: 'Colors',
        description:
          'Adjust box, Arabic, translation, metadata, and opacity when the selected style needs a small override.',
      },
    ],
  },
  {
    title: 'Create program content',
    summary: 'Recitations, announcements, timers, and countdowns.',
    items: [
      {
        title: 'Recitations',
        description:
          'Build noha, matam, marshiya, and qasida slide sets, then present them now or add them to Playlist.',
      },
      {
        title: 'Announcements',
        description:
          'Create quick text, alerts, notes, and other one-off slides for the current program.',
      },
      {
        title: 'Timers and salaat countdowns',
        description:
          'Use timed announcement content when the room needs a countdown or a visible time reminder.',
      },
    ],
  },
  {
    title: 'Account and feedback',
    summary: 'Saved work, workspace access, bugs, and suggestions.',
    items: [
      {
        title: 'Account',
        description:
          'Sign in when you need saved work, workspace access, or Follow room features.',
      },
      {
        title: 'Feedback',
        description:
          'Send bugs or suggestions from the operator screen. If sending fails, the note stays local.',
      },
    ],
  },
]

export function PresenterApp({ backgroundAssetCatalogOverride }: PresenterAppProps = {}) {
  const phaseOneContentLibrary = usePhaseOneContentLibrary()
  const loadedBackgroundAssetCatalog = useBackgroundAssetCatalog()
  const backgroundAssetCatalog =
    backgroundAssetCatalogOverride ?? loadedBackgroundAssetCatalog
  const cloudAuth = useCloudAuth()
  const analytics = useMemo(() => createBrowserAnalytics(), [])
  const followRoomServices = useMemo(
    () => createBrowserFollowRoomServices(import.meta.env),
    [],
  )
  const customContentLibrary = useCloudCustomContentLibrary(cloudAuth.state)
  const customContentTemplates = useLocalCustomContentTemplates()
  const deckLibrary = useCloudDeckLibrary(cloudAuth.state)
  const localContentItems = useMemo(
    () => [...customContentLibrary.items, ...deckLibrary.items],
    [customContentLibrary.items, deckLibrary.items],
  )
  const contentLibrary = useMemo(
    () => ({
      ...phaseOneContentLibrary,
      items: [...phaseOneContentLibrary.items, ...localContentItems],
      async searchContent(term: string, options?: { filter?: PresenterSearchFilter }) {
        const phaseResults = await phaseOneContentLibrary.searchContent(term, options)
        const localResults = shouldSearchLocalContent(options?.filter ?? 'all')
          ? searchLocalPresenterContent(term, localContentItems)
          : []

        return rankPresenterSearchResults([...phaseResults, ...localResults])
      },
      async getContentItem(id: string) {
        return (
          localContentItems.find((item) => item.id === id) ??
          phaseOneContentLibrary.getContentItem(id)
        )
      },
    }),
    [localContentItems, phaseOneContentLibrary],
  )
  const presenter = usePresenterSession(contentLibrary)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchInteractionRef = useRef<HTMLDivElement>(null)
  const storage = useMemo(() => getBrowserStorage(), [])
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<readonly PresenterSearchResult[]>([])
  const [searchFilter, setSearchFilter] = useState<PresenterSearchFilter>('all')
  const [searchFilterMenuOpen, setSearchFilterMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [focusedSearchIndex, setFocusedSearchIndex] = useState(0)
  const [searchSectionOpen, setSearchSectionOpen] = useState(false)
  const [toolsSectionOpen, setToolsSectionOpen] = useState(false)
  const [activeToolSection, setActiveToolSection] = useState<ToolSectionId>('playlist')
  const [accountOpen, setAccountOpen] = useState(false)
  const [accountPrompt, setAccountPrompt] = useState<AccountPrompt>('default')
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [followRoomOpen, setFollowRoomOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [followRoomState, setFollowRoomState] = useState<FollowRoomOperatorState>({
    status: 'idle',
    audienceNavigationMode: 'live_only',
  })
  const lastFollowRoomPublishKeyRef = useRef('')
  const [chorusReturnContentId, setChorusReturnContentId] = useState<string | null>(null)
  const [previewStripWindow, setPreviewStripWindow] = useState(initialPreviewStripWindow)
  const [operatorTheme, setOperatorTheme] = useState<OperatorTheme>(() =>
    readPersistedOperatorTheme(storage),
  )
  const feedbackService = useMemo(() => {
    const localFeedbackProvider = createLocalFeedbackProvider(storage)
    const cloudFeedback = createBrowserCloudFeedbackProvider(import.meta.env)
    const notificationSetup = createBrowserFeedbackNotificationProvider(import.meta.env)
    const feedbackProvider = cloudFeedback.ok
      ? createFallbackFeedbackProvider({
          fallback: localFeedbackProvider,
          primary: cloudFeedback.provider,
        })
      : localFeedbackProvider

    return createFeedbackService(
      notificationSetup.ok
        ? createNotifyingFeedbackProvider({
            notifications: notificationSetup.provider,
            provider: feedbackProvider,
          })
        : feedbackProvider,
      { analytics },
    )
  }, [analytics, storage])
  const activeFrame = presenter.activeContent
    ? buildPresentationFrame({
        content: presenter.activeContent,
        look: defaultOutputLooks[presenter.state.display.outputLook],
      })
    : null
  const automaticTemplate = presenter.activeContent
    ? resolvePresenterDisplayTemplate({
        content: presenter.activeContent,
        outputLook: presenter.state.display.outputLook,
      })
    : null
  const activeTemplate = presenter.activeContent
    ? resolvePresenterDisplayTemplate({
        content: presenter.activeContent,
        outputLook: presenter.state.display.outputLook,
        templateFamilyId: presenter.state.display.templateFamilyId,
      })
    : null
  const backgroundAssetOptions = useMemo(
    () =>
      getPresenterBackgroundAssetOptions({
        catalog: backgroundAssetCatalog.catalog ?? emptyBackgroundAssetCatalog,
        content: presenter.activeContent,
        outputLook: presenter.state.display.outputLook,
      }),
    [
      backgroundAssetCatalog.catalog,
      presenter.activeContent,
      presenter.state.display.outputLook,
    ],
  )
  const selectedBackgroundAsset = useMemo(
    () =>
      getSelectedPresenterBackgroundAsset({
        assetId: presenter.state.display.backgroundAssetId,
        catalog: backgroundAssetCatalog.catalog,
        outputLook: presenter.state.display.outputLook,
      }),
    [
      backgroundAssetCatalog.catalog,
      presenter.state.display.backgroundAssetId,
      presenter.state.display.outputLook,
    ],
  )
  const effectiveBackgroundAsset = useMemo(
    () =>
      getEffectivePresenterBackgroundAsset({
        catalog: backgroundAssetCatalog.catalog,
        content: presenter.activeContent,
        display: presenter.state.display,
      }),
    [backgroundAssetCatalog.catalog, presenter.activeContent, presenter.state.display],
  )
  const automaticBackgroundAsset = useMemo(
    () => backgroundAssetOptions.find((option) => option.recommendation)?.asset ?? null,
    [backgroundAssetOptions],
  )
  const [inlineEditPrototypeVariant, setInlineEditPrototypeVariant] =
    useInlineEditPrototypeVariant()
  const [inlineEditActiveLineId, setInlineEditActiveLineId] = useState<string | null>(null)
  const [inlineEditModeOn, setInlineEditModeOn] = useState(false)
  const [inlineEditBackgroundPickerOpen, setInlineEditBackgroundPickerOpen] =
    useState(false)
  const inlineEditCanvasRef = useRef<HTMLDivElement>(null)
  const inlineEditEnabled =
    inlineEditPrototypeVariant !== 'off' &&
    (inlineEditPrototypeVariant !== 'c' || inlineEditModeOn)
  const inlineEditToolbar = useInlineEditSelectionToolbar({
    canvasRef: inlineEditCanvasRef,
    content: presenter.activeContent,
    enabled: inlineEditEnabled,
    onContentChange: presenter.updateActiveContent,
  })
  function clearInlineEditActiveLine(): void {
    const targetLineId = inlineEditToolbar.selection?.lineId ?? inlineEditActiveLineId
    if (targetLineId) {
      inlineEditToolbar.clearLine(targetLineId)
    }
  }
  const chorusTargetContent = useMemo(
    () => getDeckChorusTarget(presenter.activeContent, contentLibrary.items),
    [contentLibrary.items, presenter.activeContent],
  )
  const chorusReturnContent = useMemo(() => {
    if (!chorusReturnContentId || !isDeckChorusContent(presenter.activeContent)) {
      return null
    }

    return contentLibrary.items.find((item) => item.id === chorusReturnContentId) ?? null
  }, [chorusReturnContentId, contentLibrary.items, presenter.activeContent])
  const previewStrip = useMemo(
    () =>
      buildPresenterPreviewStrip({
        afterCount: previewStripWindow.afterCount,
        beforeCount: previewStripWindow.beforeCount,
        contentLibrary,
        state: presenter.state,
      }),
    [contentLibrary, presenter.state, previewStripWindow],
  )
  const followRoomPublishKey = useMemo(
    () =>
      presenter.activeContent
        ? createFollowRoomPublishKey({
            audienceNavigationMode: followRoomState.audienceNavigationMode,
            content: presenter.activeContent,
            presenterState: presenter.state,
            previewStrip,
          })
        : '',
    [
      followRoomState.audienceNavigationMode,
      presenter.activeContent,
      presenter.state,
      previewStrip,
    ],
  )
  const activeFollowRoomJoinUrl = isFollowRoomActiveState(followRoomState)
    ? getFollowRoomJoinUrl(followRoomState.joinCode)
    : ''
  const followRoomInviteDisplayMode =
    isFollowRoomActiveState(followRoomState) &&
    presenter.state.followRoomInvite?.joinCode === followRoomState.joinCode
      ? presenter.state.followRoomInvite.displayMode
      : null
  const followRoomInviteOverlayPlacement =
    followRoomInviteDisplayMode === 'full_slide' ? 'frame' : 'panel'
  const setPresenterFollowRoomInvite = presenter.setFollowRoomInvite
  const signedInUserId =
    cloudAuth.state.status === 'signed-in' ? cloudAuth.state.session.user.id : ''

  usePresenterHotkeys(presenter, {
    onSearchShortcut: (initialValue) => {
      setSearchTerm(initialValue)
      setSearchOpen(true)
      setSearchSectionOpen(true)
      setFocusedSearchIndex(0)
      window.requestAnimationFrame(() => searchInputRef.current?.focus())
    },
  })

  useEffect(() => {
    storage?.setItem(operatorThemeStorageKey, operatorTheme)
  }, [operatorTheme, storage])

  useEffect(() => {
    if (!searchFilterMenuOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        event.target instanceof Node &&
        !searchInteractionRef.current?.contains(event.target)
      ) {
        setSearchFilterMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [searchFilterMenuOpen])

  useEffect(() => {
    if (!searchOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        event.target instanceof Node &&
        !searchInteractionRef.current?.contains(event.target)
      ) {
        setSearchOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [searchOpen])

  useEffect(() => {
    let active = true
    const normalizedTerm = searchTerm.trim()

    if (!normalizedTerm) {
      return () => {
        active = false
      }
    }

    const timeout = window.setTimeout(() => {
      contentLibrary.searchContent(searchTerm, { filter: searchFilter }).then(
        (results) => {
          if (!active) {
            return
          }

          setSearchResults((currentResults) =>
            haveSameSearchResults(currentResults, results) ? currentResults : results,
          )
          setFocusedSearchIndex((index) =>
            Math.min(index, Math.max(results.length - 1, 0)),
          )
        },
        () => {
          if (active) {
            setSearchResults((currentResults) =>
              currentResults.length === 0 ? currentResults : [],
            )
            setFocusedSearchIndex((index) => (index === 0 ? index : 0))
          }
        },
      )
    }, searchInputDebounceMs)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [contentLibrary, searchFilter, searchTerm])

  const focusedSearchResult = searchResults[focusedSearchIndex] ?? searchResults[0]
  const normalizedSearchTerm = searchTerm.trim()

  function presentSearchResult(result: ContentItem): void {
    presenter.presentContentNow(result)
    setSearchFilterMenuOpen(false)
    setSearchOpen(false)
    setSearchTerm('')
    searchInputRef.current?.blur()
  }

  function addSearchResult(result: ContentItem): void {
    presenter.addContentToQueue(result)
    focusOperatorArea('playlist')
    setSearchFilterMenuOpen(false)
    if (searchResultInteraction.closePopoverAfterAddToPlaylist) {
      setSearchOpen(false)
    }
    searchInputRef.current?.blur()
  }

  function toggleOperatorTheme(): void {
    setOperatorTheme((theme) => (theme === 'dark' ? 'light' : 'dark'))
  }

  function setPresentationMode(mode: 'playlist' | 'source-browse'): void {
    if (mode === 'playlist') {
      focusOperatorArea('playlist')
    }

    if (mode === 'playlist' && presenter.state.queue.length === 0) {
      return
    }

    const previousMode = presenter.state.mode

    presenter.setMode(mode)

    if (previousMode !== mode) {
      void trackPresentationModeChanged(analytics, {
        mode,
        previousMode,
        trigger: 'mode_toggle',
      })
    }
  }

  function selectPreviewStripItem(item: PresenterPreviewStripItem): void {
    if (item.type === 'playlist') {
      presenter.selectEntry(item.queueIndex)
      return
    }

    presenter.presentContentNow(item.content)
  }

  function loadEarlierPreviewStripPage(): void {
    setPreviewStripWindow((window) => ({
      ...window,
      beforeCount: window.beforeCount + previewStripPageSize,
    }))
  }

  function loadLaterPreviewStripPage(): void {
    setPreviewStripWindow((window) => ({
      ...window,
      afterCount: window.afterCount + previewStripPageSize,
    }))
  }

  function focusOperatorArea(target: ToolSectionId): void {
    setActiveToolSection(target)
    setToolsSectionOpen(true)
  }

  function presentCustomContentNow(
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ): void {
    presenter.setOutputLook(preferredOutputLook)
    presenter.presentContentNow(item)
  }

  function addCustomContentToPlaylist(
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ): void {
    presenter.addContentToQueue(item, {
      outputLookOverride: preferredOutputLook,
    })
    focusOperatorArea('playlist')
  }

  function saveDeck(
    draft: DeckSetDraft,
    options?: { rawText?: string },
  ): DeckBuilderSaveResult | Promise<DeckBuilderSaveResult> {
    return deckLibrary.saveDeck(draft, options)
  }

  function presentDeckSetNow(
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ): void {
    presenter.setOutputLook(preferredOutputLook)
    presenter.presentContentNow(item)
  }

  function addDeckSetToPlaylist(
    items: readonly ContentItem[],
    preferredOutputLook: OutputLookKind,
  ): void {
    for (const item of items) {
      presenter.addContentToQueue(item, {
        outputLookOverride: preferredOutputLook,
      })
    }
    focusOperatorArea('playlist')
  }

  function showDeckChorus(): void {
    if (!presenter.activeContent || !chorusTargetContent) {
      return
    }

    setChorusReturnContentId(presenter.activeContent.id)
    presenter.presentContentNow(chorusTargetContent)
  }

  function returnFromDeckChorus(): void {
    if (!chorusReturnContent) {
      return
    }

    presenter.presentContentNow(chorusReturnContent)
    setChorusReturnContentId(null)
  }

  function setFollowRoomAudienceNavigationMode(
    audienceNavigationMode: FollowRoomAudienceNavigationMode,
  ): void {
    setFollowRoomState((current) =>
      isFollowRoomActiveState(current)
        ? current
        : {
            ...current,
            audienceNavigationMode,
          },
    )
  }

  function requestFollowRoomSignIn(): void {
    setFollowRoomOpen(false)
    setHelpOpen(false)
    setAccountPrompt('follow-room')
    setAccountOpen(true)
  }

  async function startFollowRoom(): Promise<void> {
    if (!followRoomServices.ok) {
      setFollowRoomState((current) => ({
        ...current,
        status: 'idle',
        error: followRoomServices.errors.join(' '),
      }))
      return
    }

    if (cloudAuth.state.status !== 'signed-in') {
      requestFollowRoomSignIn()
      setFollowRoomState((current) => ({
        ...current,
        status: 'idle',
        error: 'Sign in before starting a follow room.',
      }))
      return
    }

    if (!presenter.activeContent) {
      setFollowRoomState((current) => ({
        ...current,
        status: 'idle',
        error: 'Choose content before starting a follow room.',
      }))
      return
    }

    const audienceNavigationMode = followRoomState.audienceNavigationMode
    const createdAt = new Date()
    const createdAtIso = createdAt.toISOString()
    const expiresAt = new Date(
      createdAt.getTime() + followRoomExpiryHours * 60 * 60 * 1000,
    ).toISOString()
    const joinCode = generateFollowRoomJoinCode()

    setPresenterFollowRoomInvite(null)
    setFollowRoomState({
      status: 'starting',
      audienceNavigationMode,
      message: 'Starting follow room.',
    })

    try {
      const startResult = await followRoomServices.repository.startRoom({
        audienceNavigationMode,
        createdAt: createdAtIso,
        createdByUserId: signedInUserId,
        expiresAt,
        joinCode,
      })
      const publishedAt = new Date()
      const publishedAtIso = publishedAt.toISOString()
      const published = await followRoomServices.repository.publishSnapshot(
        createFollowRoomPublishInput({
          audienceNavigationMode,
          content: presenter.activeContent,
          presenterState: presenter.state,
          previewStrip,
          revision: 1,
          roomExpiresAt: getFollowRoomExpiresAt(publishedAt),
          roomId: startResult.room.id,
          updatedAt: publishedAtIso,
          updatedByUserId: signedInUserId,
        }),
      )
      lastFollowRoomPublishKeyRef.current = followRoomPublishKey

      try {
        await followRoomServices.realtimeRepository.publishSnapshot(published)
      } catch (realtimeError) {
        setFollowRoomState({
          status: 'active',
          audienceNavigationMode,
          error: `Room started, but live broadcast failed: ${getFollowRoomErrorMessage(realtimeError)}`,
          expiresAt: published.room.expiresAt,
          joinCode: startResult.joinCode,
          lastPublishedAt: published.snapshot.generatedAt,
          revision: published.snapshot.revision,
          roomId: startResult.room.id,
        })
        return
      }

      setFollowRoomState({
        status: 'active',
        audienceNavigationMode,
        expiresAt: published.room.expiresAt,
        joinCode: startResult.joinCode,
        lastPublishedAt: published.snapshot.generatedAt,
        message: 'Follow room started.',
        revision: published.snapshot.revision,
        roomId: startResult.room.id,
      })
    } catch (error) {
      setFollowRoomState({
        status: 'idle',
        audienceNavigationMode,
        error: getFollowRoomErrorMessage(error),
      })
    }
  }

  const publishCurrentFollowRoom = useCallback(
    async (
      options: {
        publishKey?: string
        trigger?: 'auto' | 'manual'
      } = {},
    ): Promise<void> => {
      const trigger = options.trigger ?? 'manual'

      if (
        !followRoomServices.ok ||
        cloudAuth.state.status !== 'signed-in' ||
        !presenter.activeContent ||
        !isFollowRoomActiveState(followRoomState)
      ) {
        return
      }

      const activeRoom = followRoomState

      setFollowRoomState({
        ...activeRoom,
        status: 'publishing',
        error: '',
        message: trigger === 'auto' ? 'Updating followers.' : 'Syncing current item.',
      })

      try {
        const publishedAt = new Date()
        const publishedAtIso = publishedAt.toISOString()
        const published = await followRoomServices.repository.publishSnapshot(
          createFollowRoomPublishInput({
            audienceNavigationMode: activeRoom.audienceNavigationMode,
            content: presenter.activeContent,
            presenterState: presenter.state,
            previewStrip,
            revision: activeRoom.revision + 1,
            roomExpiresAt: getFollowRoomExpiresAt(publishedAt),
            roomId: activeRoom.roomId,
            updatedAt: publishedAtIso,
            updatedByUserId: signedInUserId,
          }),
        )
        lastFollowRoomPublishKeyRef.current = options.publishKey ?? followRoomPublishKey

        try {
          await followRoomServices.realtimeRepository.publishSnapshot(published)
        } catch (realtimeError) {
          setFollowRoomState({
            ...activeRoom,
            status: 'active',
            error: `Current item saved, but live broadcast failed: ${getFollowRoomErrorMessage(realtimeError)}`,
            expiresAt: published.room.expiresAt,
            lastPublishedAt: published.snapshot.generatedAt,
            revision: published.snapshot.revision,
          })
          return
        }

        setFollowRoomState({
          ...activeRoom,
          status: 'active',
          expiresAt: published.room.expiresAt,
          lastPublishedAt: published.snapshot.generatedAt,
          message: trigger === 'auto' ? 'Followers updated.' : 'Current item synced.',
          revision: published.snapshot.revision,
        })
      } catch (error) {
        setFollowRoomState({
          ...activeRoom,
          status: 'active',
          error: getFollowRoomErrorMessage(error),
        })
      }
    },
    [
      cloudAuth.state.status,
      followRoomPublishKey,
      followRoomServices,
      followRoomState,
      presenter.activeContent,
      presenter.state,
      previewStrip,
      signedInUserId,
    ],
  )

  useEffect(() => {
    if (
      !followRoomServices.ok ||
      cloudAuth.state.status !== 'signed-in' ||
      !presenter.activeContent ||
      !followRoomPublishKey ||
      !isFollowRoomActiveState(followRoomState) ||
      followRoomState.status !== 'active' ||
      lastFollowRoomPublishKeyRef.current === followRoomPublishKey
    ) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void publishCurrentFollowRoom({
        publishKey: followRoomPublishKey,
        trigger: 'auto',
      })
    }, followRoomAutoPublishDebounceMs)

    return () => window.clearTimeout(timeoutId)
  }, [
    cloudAuth.state.status,
    followRoomPublishKey,
    followRoomServices.ok,
    followRoomState,
    presenter.activeContent,
    publishCurrentFollowRoom,
  ])

  useEffect(() => {
    if (isFollowRoomActiveState(followRoomState)) {
      return
    }

    if (presenter.state.followRoomInvite) {
      setPresenterFollowRoomInvite(null)
    }
  }, [followRoomState, presenter.state.followRoomInvite, setPresenterFollowRoomInvite])

  useEffect(() => {
    if (!isFollowRoomActiveState(followRoomState)) {
      return
    }

    const activeRoom = followRoomState
    const expiresAtMs = new Date(activeRoom.expiresAt).getTime()

    if (!Number.isFinite(expiresAtMs)) {
      return
    }

    function expireLocalRoom(): void {
      setFollowRoomState((current) =>
        isFollowRoomActiveState(current) && current.roomId === activeRoom.roomId
          ? {
              status: 'idle',
              audienceNavigationMode: current.audienceNavigationMode,
              message: 'Follow room expired.',
            }
          : current,
      )
      setPresenterFollowRoomInvite(null)
    }

    const remainingMs = expiresAtMs - Date.now()

    if (remainingMs <= 0) {
      expireLocalRoom()
      return
    }

    const timeoutId = window.setTimeout(expireLocalRoom, remainingMs)

    return () => window.clearTimeout(timeoutId)
  }, [followRoomState, setPresenterFollowRoomInvite])

  async function endFollowRoom(): Promise<void> {
    if (!followRoomServices.ok || !isFollowRoomActiveState(followRoomState)) {
      return
    }

    const activeRoom = followRoomState

    setFollowRoomState({
      ...activeRoom,
      status: 'ending',
      error: '',
      message: 'Ending follow room.',
    })

    try {
      await followRoomServices.repository.endRoom({
        endedAt: new Date().toISOString(),
        roomId: activeRoom.roomId,
      })

      setFollowRoomState({
        status: 'idle',
        audienceNavigationMode: activeRoom.audienceNavigationMode,
        message: 'Follow room ended.',
      })
      setPresenterFollowRoomInvite(null)
    } catch (error) {
      setFollowRoomState({
        ...activeRoom,
        status: 'active',
        error: getFollowRoomErrorMessage(error),
      })
    }
  }

  function copyFollowRoomLink(): void {
    if (!isFollowRoomActiveState(followRoomState)) {
      return
    }

    void navigator.clipboard
      .writeText(getFollowRoomJoinUrl(followRoomState.joinCode))
      .then(
        () => {
          setFollowRoomState((current) =>
            isFollowRoomActiveState(current)
              ? { ...current, message: 'Join link copied.' }
              : current,
          )
        },
        (error) => {
          setFollowRoomState((current) =>
            isFollowRoomActiveState(current)
              ? { ...current, error: getFollowRoomErrorMessage(error) }
              : current,
          )
        },
      )
  }

  function setFollowRoomInviteDisplayMode(
    displayMode: PresenterFollowRoomInviteDisplayMode | null,
  ): void {
    if (!isFollowRoomActiveState(followRoomState)) {
      setPresenterFollowRoomInvite(null)
      return
    }

    if (!displayMode) {
      setPresenterFollowRoomInvite(null)
      setFollowRoomState((current) =>
        isFollowRoomActiveState(current)
          ? { ...current, message: 'Join card hidden from output.' }
          : current,
      )
      return
    }

    setPresenterFollowRoomInvite({
      displayMode,
      expiresAt: followRoomState.expiresAt,
      joinCode: followRoomState.joinCode,
      joinUrl: getFollowRoomJoinUrl(followRoomState.joinCode),
    })
    setFollowRoomState((current) =>
      isFollowRoomActiveState(current)
        ? {
            ...current,
            message:
              displayMode === 'full_slide'
                ? 'Join card is taking over the output.'
                : 'Join card shown over the output text.',
          }
        : current,
    )
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (!searchResults.length) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSearchOpen(true)
      setFocusedSearchIndex((index) => Math.min(index + 1, searchResults.length - 1))
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setFocusedSearchIndex((index) => Math.max(index - 1, 0))
      return
    }

    if (event.key === 'Enter' && focusedSearchResult) {
      event.preventDefault()

      if (event.shiftKey) {
        addSearchResult(focusedSearchResult.item)
        return
      }

      presentSearchResult(focusedSearchResult.item)
    }
  }

  return (
    <main
      className="min-h-svh overflow-x-hidden bg-paper text-ink lg:h-svh lg:overflow-hidden"
      data-theme={operatorTheme}
    >
      <div className="mx-auto flex min-h-svh max-w-[1500px] flex-col px-4 py-3 md:px-5 lg:h-full lg:min-h-0">
        <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 pb-3 lg:flex lg:items-start lg:justify-between">
          <div className="contents lg:flex lg:min-w-0 lg:flex-wrap lg:items-center lg:gap-3">
            <div className="col-start-1 row-start-1 min-w-0 max-w-full lg:min-w-[180px]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                Wilayah Presenter
              </p>
              <h1 className="truncate text-xl font-bold leading-tight">
                {presenter.activeContent?.title ?? 'Al-Fatihah 1:1'}
              </h1>
            </div>
            <div className="col-start-1 row-start-2 flex min-w-0 items-center gap-2">
              <div className="relative flex items-center gap-1 rounded-compact border border-line bg-surface p-0.5 lg:p-1">
                <Button
                  aria-expanded={accountOpen}
                  aria-label="Open account"
                  onClick={() => {
                    setAccountPrompt('default')
                    setAccountOpen(true)
                    setHelpOpen(false)
                  }}
                  size="icon"
                  title="Account"
                >
                  <UserCircle aria-hidden="true" size={16} />
                </Button>
                {accountOpen ? (
                  <AccountPopover
                    auth={cloudAuth}
                    onClose={() => setAccountOpen(false)}
                    signInPrompt={accountPrompt}
                  />
                ) : null}
                <Button
                  onClick={() => {
                    setFeedbackOpen(true)
                    setHelpOpen(false)
                    setAccountOpen(false)
                  }}
                  size="icon"
                  aria-label="Report bug or send feedback"
                  title="Report bug or send feedback"
                >
                  <MessageSquareText aria-hidden="true" size={16} />
                </Button>
                <Button
                  onClick={toggleOperatorTheme}
                  size="icon"
                  aria-label={
                    operatorTheme === 'dark'
                      ? 'Use light operator theme'
                      : 'Use dark operator theme'
                  }
                  title={
                    operatorTheme === 'dark'
                      ? 'Use light operator theme'
                      : 'Use dark operator theme'
                  }
                >
                  {operatorTheme === 'dark' ? (
                    <Sun aria-hidden="true" size={16} />
                  ) : (
                    <Moon aria-hidden="true" size={16} />
                  )}
                </Button>
                <Button
                  aria-expanded={helpOpen}
                  aria-label="Open operator help"
                  onClick={() => {
                    setHelpOpen((open) => !open)
                    setAccountOpen(false)
                  }}
                  size="icon"
                  title="Help"
                >
                  <CircleHelp aria-hidden="true" size={16} />
                </Button>
                {helpOpen ? (
                  <OperatorHelpPopover onClose={() => setHelpOpen(false)} />
                ) : null}
              </div>
            </div>
          </div>
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-2 lg:justify-self-end">
            <div className="col-start-2 row-start-1 flex items-center gap-2 self-start justify-self-end lg:order-2">
              <div className="relative flex items-center gap-2">
                <div className="inline-flex items-center rounded-compact shadow-sm">
                  <Button
                    className="rounded-r-none border-r-0 shadow-none"
                    intent="success"
                    onClick={() => presenter.openOutputWindow()}
                    title="Open the live output window"
                  >
                    <MonitorPlay aria-hidden="true" size={18} />
                    Present
                  </Button>
                  {isFollowRoomActiveState(followRoomState) ? (
                    <Button
                      aria-expanded={followRoomOpen}
                      aria-label={`Manage follow room ${followRoomState.joinCode}`}
                      className="-ml-px max-w-[180px] rounded-l-none border-l border-l-white/35 px-2.5 shadow-none"
                      disabled={followRoomState.status === 'ending'}
                      intent="success"
                      onClick={() => {
                        setFollowRoomOpen((open) => !open)
                        setAccountOpen(false)
                        setHelpOpen(false)
                      }}
                      title="Manage audience follow room"
                    >
                      <Radio aria-hidden="true" size={15} />
                      <span>Live</span>
                      <span className="truncate font-mono">
                        {followRoomState.joinCode}
                      </span>
                      <ChevronDown aria-hidden="true" size={15} />
                    </Button>
                  ) : (
                    <Button
                      aria-expanded={followRoomOpen}
                      aria-label="Follow room options"
                      className="-ml-px rounded-l-none border-l border-l-white/35 shadow-none"
                      disabled={followRoomState.status === 'starting'}
                      intent="success"
                      onClick={() => {
                        setFollowRoomOpen((open) => !open)
                        setAccountOpen(false)
                        setHelpOpen(false)
                      }}
                      size="icon"
                      title="Start a follow room"
                    >
                      <ChevronDown aria-hidden="true" size={18} />
                    </Button>
                  )}
                </div>
                {isFollowRoomActiveState(followRoomState) ? (
                  <Button
                    className="border-red/30 bg-red/10 px-2.5 text-red hover:border-red hover:bg-red/10"
                    disabled={followRoomState.status !== 'active'}
                    onClick={() => void endFollowRoom()}
                    size="sm"
                    title="Stop follow room"
                  >
                    <Square aria-hidden="true" size={14} />
                    Stop
                  </Button>
                ) : null}
                {followRoomOpen ? (
                  <FollowRoomPanel
                    activeJoinUrl={activeFollowRoomJoinUrl}
                    canStart={Boolean(presenter.activeContent)}
                    configured={followRoomServices.ok}
                    inviteDisplayMode={followRoomInviteDisplayMode}
                    onAudienceNavigationModeChange={setFollowRoomAudienceNavigationMode}
                    onClose={() => setFollowRoomOpen(false)}
                    onCopyLink={copyFollowRoomLink}
                    onEnd={() => void endFollowRoom()}
                    onInviteDisplayModeChange={setFollowRoomInviteDisplayMode}
                    onPublish={() => void publishCurrentFollowRoom({ trigger: 'manual' })}
                    onRequestSignIn={requestFollowRoomSignIn}
                    onStart={() => void startFollowRoom()}
                    signedIn={cloudAuth.state.status === 'signed-in'}
                    state={followRoomState}
                  />
                ) : null}
              </div>
            </div>
            <div className="col-start-2 row-start-2 self-center justify-self-end lg:order-1">
              <ModeToggle
                hasTemporaryContent={presenter.hasTemporaryContent}
                mode={presenter.state.mode}
                onModeChange={setPresentationMode}
              />
            </div>
          </div>
        </header>

        <section className="grid flex-1 content-start gap-3 md:gap-4 lg:min-h-0 lg:content-stretch lg:grid-cols-[minmax(320px,0.78fr)_minmax(520px,1.22fr)] lg:overflow-hidden xl:grid-cols-[minmax(360px,0.78fr)_minmax(520px,1.22fr)]">
          <div className="order-2 grid min-h-0 content-start gap-4 lg:order-1 lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:content-stretch lg:overflow-hidden">
            <CollapsibleOperatorSection
              ariaLabel="Quran search"
              className="relative z-20 overflow-visible p-3"
              desktopHeader={false}
              eyebrow="Search"
              onToggle={() => setSearchSectionOpen((open) => !open)}
              open={searchSectionOpen}
              title="Find and present"
            >
              <div className="relative mt-3 lg:mt-0" ref={searchInteractionRef}>
                <TextField
                  ref={searchInputRef}
                  className={['h-10 text-sm', searchTerm ? 'pr-24' : '']
                    .filter(Boolean)
                    .join(' ')}
                  label="Reference, title, or text"
                  leading={<Search aria-hidden="true" size={18} />}
                  onChange={(event) => {
                    const nextTerm = event.target.value

                    setSearchTerm(nextTerm)
                    setFocusedSearchIndex(0)
                    setSearchOpen(Boolean(nextTerm.trim()))
                    setSearchSectionOpen(true)
                    if (!nextTerm.trim()) {
                      setSearchResults((currentResults) =>
                        currentResults.length === 0 ? currentResults : [],
                      )
                    }
                  }}
                  onFocus={() => setSearchOpen(Boolean(searchTerm.trim()))}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={
                    'Try searching 2:1, Baqarah, Ashura, Al-Kafi or even "Knowledge"'
                  }
                  trailing={
                    <div className="flex items-center gap-1">
                      {searchTerm ? (
                        <button
                          aria-label="Clear search"
                          className="grid size-8 cursor-pointer place-items-center rounded-compact border border-transparent text-muted transition-colors hover:border-line hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                          onClick={() => {
                            setSearchTerm('')
                            setSearchResults((currentResults) =>
                              currentResults.length === 0 ? currentResults : [],
                            )
                            setSearchOpen(false)
                            setSearchFilterMenuOpen(false)
                            setFocusedSearchIndex(0)
                            window.requestAnimationFrame(() =>
                              searchInputRef.current?.focus(),
                            )
                          }}
                          title="Clear search"
                          type="button"
                        >
                          <X aria-hidden="true" size={16} />
                        </button>
                      ) : null}
                      <button
                        aria-expanded={searchFilterMenuOpen}
                        aria-label={`Search filters: ${getSearchFilterOption(searchFilter).label}`}
                        className="grid size-8 cursor-pointer place-items-center rounded-compact border border-line bg-soft text-muted transition-colors hover:border-saffron hover:bg-saffron/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                        onClick={() => setSearchFilterMenuOpen((open) => !open)}
                        title={`Search filters: ${getSearchFilterOption(searchFilter).label}`}
                        type="button"
                      >
                        <SlidersHorizontal aria-hidden="true" size={16} />
                      </button>
                    </div>
                  }
                  value={searchTerm}
                />
                {searchFilterMenuOpen ? (
                  <SearchFilterMenu
                    activeFilter={searchFilter}
                    onSelect={(filter) => {
                      setSearchFilter(filter)
                      setFocusedSearchIndex(0)
                      setSearchOpen(Boolean(searchTerm.trim()))
                      setSearchFilterMenuOpen(false)
                      window.requestAnimationFrame(() => searchInputRef.current?.focus())
                    }}
                  />
                ) : null}

                {searchOpen && searchResults.length ? (
                  <div
                    className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-[44vh] overflow-y-auto rounded-panel border border-line bg-surface p-2 shadow-2xl"
                    data-mobile-search-results="true"
                  >
                    {searchResults.map((result, index) => {
                      const focused = index === focusedSearchIndex

                      return (
                        <div
                          className={[
                            'grid gap-3 rounded-compact border p-3 transition sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center',
                            'hover:border-saffron hover:bg-soft',
                            focused ? 'border-saffron bg-soft' : 'border-transparent',
                          ].join(' ')}
                          data-search-result-id={result.item.id}
                          key={result.item.id}
                          onMouseEnter={() => setFocusedSearchIndex(index)}
                        >
                          <button
                            className="min-w-0 cursor-pointer text-left"
                            onClick={() => presentSearchResult(result.item)}
                            onFocus={() => setFocusedSearchIndex(index)}
                            type="button"
                          >
                            <SearchResultMeta item={result.item} />
                            <h2 className="mt-1 truncate text-sm font-bold">
                              <HighlightedText
                                query={normalizedSearchTerm}
                                text={result.item.title}
                              />
                            </h2>
                            <SearchResultPreviewText
                              item={result.item}
                              query={normalizedSearchTerm}
                            />
                          </button>
                          <div className="flex gap-2 sm:justify-end">
                            <Button
                              data-search-result-action="present"
                              intent="primary"
                              onClick={() => presentSearchResult(result.item)}
                              onFocus={() => setFocusedSearchIndex(index)}
                              size="sm"
                              title="Present now"
                            >
                              <Play aria-hidden="true" size={14} />
                              Present
                            </Button>
                            <Button
                              data-search-result-action="add"
                              onClick={() => addSearchResult(result.item)}
                              onFocus={() => setFocusedSearchIndex(index)}
                              size="sm"
                              title="Add to playlist"
                            >
                              <Plus aria-hidden="true" size={14} />
                              Add
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            </CollapsibleOperatorSection>

            <CollapsibleOperatorSection
              ariaLabel="operator tools"
              className="flex min-h-0 flex-col overflow-hidden p-3"
              desktopHeader={false}
              eyebrow="Tools"
              onToggle={() => setToolsSectionOpen((open) => !open)}
              open={toolsSectionOpen}
              title="Tools"
            >
              <OperatorToolsPanel
                activeIndex={presenter.state.activeIndex}
                activeFrame={activeFrame}
                activeSection={activeToolSection}
                activeTemplate={activeTemplate}
                automaticTemplate={automaticTemplate}
                automaticBackgroundAsset={automaticBackgroundAsset}
                backgroundAssetCatalog={backgroundAssetCatalog}
                backgroundAssetOptions={backgroundAssetOptions}
                customContentTemplates={customContentTemplates.templates}
                canSaveCustomContent={customContentLibrary.canSave}
                customContentSaveMessage={customContentLibrary.message}
                createTemporaryCustomContent={customContentLibrary.createTemporaryContent}
                inlineEditActiveLineId={inlineEditActiveLineId}
                inlineEditBackgroundPickerOpen={inlineEditBackgroundPickerOpen}
                inlineEditPrototypeVariant={inlineEditPrototypeVariant}
                mode={presenter.state.mode}
                onInlineEditClear={clearInlineEditActiveLine}
                onToggleInlineEditBackgroundPicker={() =>
                  setInlineEditBackgroundPickerOpen((open) => !open)
                }
                onAddCustomContentToPlaylist={addCustomContentToPlaylist}
                onAddDeckSetToPlaylist={addDeckSetToPlaylist}
                onDeleteCustomContent={customContentLibrary.deleteContent}
                onDeleteCustomTemplate={customContentTemplates.deleteTemplate}
                onRemove={presenter.removeEntry}
                onSectionChange={setActiveToolSection}
                onSelect={presenter.selectEntry}
                onPresentCustomContentNow={presentCustomContentNow}
                onSaveCustomContent={customContentLibrary.saveContent}
                onSaveCustomTemplate={customContentTemplates.saveTemplate}
                onPresentDeckSetNow={presentDeckSetNow}
                canSaveDeck={deckLibrary.canSave}
                createTemporaryDeckResult={deckLibrary.createTemporaryDeckResult}
                onSaveDeck={saveDeck}
                saveDeckMessage={deckLibrary.message}
                presenter={presenter}
                queue={presenter.state.queue}
                savedCustomContent={customContentLibrary.drafts}
                savedDecks={deckLibrary.decks}
                selectedBackgroundAsset={selectedBackgroundAsset}
              />
            </CollapsibleOperatorSection>
          </div>

          <Panel
            className="order-1 flex min-h-0 min-w-0 flex-col self-start overflow-y-auto p-3 md:p-5 lg:order-2"
            aria-label="live output preview"
          >
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-bold uppercase text-muted">Preview</p>
                <h2 className="truncate text-base font-bold text-ink sm:text-lg">
                  {presenter.activeContent?.title ?? 'Al-Fatihah 1:1'}
                </h2>
              </div>
              <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto">
                <PreviewNavigationControls
                  nextContent={presenter.nextContent}
                  onNext={presenter.next}
                  onPrevious={presenter.previous}
                  previousContent={presenter.previousContent}
                />
              </div>
            </div>

            <div className="presenter-preview-stage mt-3 shrink-0">
              {activeFrame ? (
                inlineEditPrototypeVariant === 'off' ? (
                  <OutputPreviewFrame
                    className="w-full"
                    frame={activeFrame}
                    display={presenter.state.display}
                    busyBackground
                    backgroundAsset={effectiveBackgroundAsset}
                    overlay={
                      followRoomInviteDisplayMode && presenter.state.followRoomInvite ? (
                        <FollowRoomInviteOverlay
                          invite={presenter.state.followRoomInvite}
                        />
                      ) : null
                    }
                    overlayPlacement={followRoomInviteOverlayPlacement}
                    template={activeTemplate ?? undefined}
                  />
                ) : (
                  <InlineEditPrototypeCanvas
                    activeLineId={inlineEditActiveLineId}
                    automaticBackgroundAsset={automaticBackgroundAsset}
                    backgroundAsset={effectiveBackgroundAsset}
                    backgroundAssetOptions={backgroundAssetOptions}
                    backgroundPickerOpen={inlineEditBackgroundPickerOpen}
                    canvasRef={inlineEditCanvasRef}
                    display={presenter.state.display}
                    editingEnabled={inlineEditEnabled}
                    frame={activeFrame}
                    modeOn={inlineEditModeOn}
                    onBackgroundClick={() =>
                      setInlineEditBackgroundPickerOpen((open) => !open)
                    }
                    onDisplayChange={presenter.setDisplay}
                    onLineClick={setInlineEditActiveLineId}
                    onToggleMode={() => setInlineEditModeOn((on) => !on)}
                    selection={inlineEditToolbar.selection}
                    onApplyMark={inlineEditToolbar.applyMark}
                    onClear={clearInlineEditActiveLine}
                    template={activeTemplate ?? undefined}
                    variant={inlineEditPrototypeVariant}
                  />
                )
              ) : (
                <div className="grid aspect-video w-full place-items-center rounded-panel bg-ink text-surface">
                  Ready to present
                </div>
              )}
            </div>

            <div className="mt-2 shrink-0 rounded-panel border border-line bg-soft p-2">
              <SlideTextSummary display={presenter.state.display} frame={activeFrame} />
              <PreviewRailActions
                chorusContent={chorusTargetContent}
                onReturnFromChorus={returnFromDeckChorus}
                onShowChorus={showDeckChorus}
                returnContent={chorusReturnContent}
              />
              <PresenterPreviewStrip
                mode={presenter.state.mode}
                onItemSelect={selectPreviewStripItem}
                onLoadEarlier={loadEarlierPreviewStripPage}
                onLoadLater={loadLaterPreviewStripPage}
                strip={previewStrip}
              />
            </div>
          </Panel>
        </section>
      </div>
      {feedbackOpen ? (
        <FeedbackDialog
          createContext={() =>
            collectFeedbackAppContext({
              outputLook: presenter.state.display.outputLook,
              presentationMode: presenter.state.mode,
            })
          }
          feedbackService={feedbackService}
          onClose={() => setFeedbackOpen(false)}
          open
        />
      ) : null}
      {import.meta.env.DEV ? (
        <InlineEditPrototypeSwitcher
          onChange={setInlineEditPrototypeVariant}
          variant={inlineEditPrototypeVariant}
        />
      ) : null}
    </main>
  )
}

function FollowRoomPanel({
  activeJoinUrl,
  canStart,
  configured,
  inviteDisplayMode,
  onAudienceNavigationModeChange,
  onClose,
  onCopyLink,
  onEnd,
  onInviteDisplayModeChange,
  onPublish,
  onRequestSignIn,
  onStart,
  signedIn,
  state,
}: {
  activeJoinUrl: string
  canStart: boolean
  configured: boolean
  inviteDisplayMode: PresenterFollowRoomInviteDisplayMode | null
  onAudienceNavigationModeChange: (mode: FollowRoomAudienceNavigationMode) => void
  onClose: () => void
  onCopyLink: () => void
  onEnd: () => void
  onInviteDisplayModeChange: (
    displayMode: PresenterFollowRoomInviteDisplayMode | null,
  ) => void
  onPublish: () => void
  onRequestSignIn: () => void
  onStart: () => void
  signedIn: boolean
  state: FollowRoomOperatorState
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const active = isFollowRoomActiveState(state)
  const busy =
    state.status === 'starting' ||
    state.status === 'publishing' ||
    state.status === 'ending'

  useEffect(() => {
    function handlePointerDown(event: PointerEvent): void {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose])

  return (
    <section
      aria-labelledby={titleId}
      className="fixed left-4 right-4 top-24 z-40 rounded-panel border border-line bg-surface p-3 text-ink shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[min(360px,calc(100vw-32px))]"
      ref={panelRef}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-muted">Follow</p>
          <h2 className="text-sm font-bold" id={titleId}>
            {active ? 'Live audience room' : 'Start follow room'}
          </h2>
        </div>
        <Button
          aria-label="Close follow room"
          onClick={onClose}
          size="icon"
          title="Close"
        >
          <X aria-hidden="true" size={16} />
        </Button>
      </div>

      <div className="mt-3 grid gap-3">
        {active ? (
          <div className="grid gap-3">
            <div className="rounded-compact border border-green/30 bg-green/10 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-green">Live now</p>
                  <p className="mt-1 font-mono text-2xl font-bold">{state.joinCode}</p>
                </div>
                <p className="shrink-0 text-right text-xs font-semibold text-muted">
                  Expires
                  <span className="block text-ink">
                    {formatFollowRoomTime(state.expiresAt)}
                  </span>
                </p>
              </div>
              {activeJoinUrl ? (
                <p className="mt-2 break-all text-xs font-semibold text-muted">
                  {formatFollowRoomJoinUrl(activeJoinUrl)}
                </p>
              ) : null}
            </div>
            <div className="rounded-compact border border-line bg-soft p-2">
              <p className="mb-2 text-xs font-bold text-muted">Output invite</p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  disabled={busy}
                  intent={inviteDisplayMode === 'overlay' ? 'primary' : 'secondary'}
                  onClick={() => onInviteDisplayModeChange('overlay')}
                  size="sm"
                  title="Show the QR join card over the current output text"
                >
                  <Eye aria-hidden="true" size={15} />
                  Overlay
                </Button>
                <Button
                  disabled={busy}
                  intent={inviteDisplayMode === 'full_slide' ? 'primary' : 'secondary'}
                  onClick={() => onInviteDisplayModeChange('full_slide')}
                  size="sm"
                  title="Show the QR join card as the whole output slide"
                >
                  <MonitorPlay aria-hidden="true" size={15} />
                  Full
                </Button>
                <Button
                  disabled={busy || !inviteDisplayMode}
                  onClick={() => onInviteDisplayModeChange(null)}
                  size="sm"
                  title="Hide the QR join card from the output"
                >
                  <X aria-hidden="true" size={15} />
                  Hide
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy}
                onClick={onCopyLink}
                size="sm"
                title="Copy join link"
              >
                <Copy aria-hidden="true" size={15} />
                Copy
              </Button>
              <Button
                disabled={busy}
                onClick={onPublish}
                size="sm"
                title="Sync the current preview to followers"
              >
                <RefreshCw aria-hidden="true" size={15} />
                Sync now
              </Button>
              <Button
                className="border-red/40 text-red hover:border-red hover:bg-red/10"
                disabled={busy}
                intent="secondary"
                onClick={onEnd}
                size="sm"
                title="Stop follow room"
              >
                <Square aria-hidden="true" size={15} />
                Stop
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-2 rounded-compact border border-line bg-soft p-1">
              <Button
                disabled={busy}
                intent={
                  state.audienceNavigationMode === 'live_only' ? 'primary' : 'secondary'
                }
                onClick={() => onAudienceNavigationModeChange('live_only')}
                size="sm"
                title="Followers stay on the live item"
              >
                Live only
              </Button>
              <Button
                disabled={busy}
                intent={
                  state.audienceNavigationMode === 'browse_allowed'
                    ? 'primary'
                    : 'secondary'
                }
                onClick={() => onAudienceNavigationModeChange('browse_allowed')}
                size="sm"
                title="Followers can browse the visible strip"
              >
                Browse
              </Button>
            </div>
            <Button
              disabled={!configured || !canStart || busy}
              intent="primary"
              onClick={signedIn ? onStart : onRequestSignIn}
              title={
                signedIn
                  ? 'Start audience follow room'
                  : 'Sign in to start audience follow room'
              }
            >
              {signedIn ? (
                <Radio aria-hidden="true" size={16} />
              ) : (
                <UserCircle aria-hidden="true" size={16} />
              )}
              {state.status === 'starting'
                ? 'Starting'
                : signedIn
                  ? 'Start room'
                  : 'Sign in to start'}
            </Button>
            <p className="text-xs font-semibold text-muted">
              Starts a temporary room for the current presenter view. Movement in Browse
              or Playlist will sync automatically.
            </p>
          </div>
        )}

        {!configured ? (
          <p className="rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
            Supabase is not configured.
          </p>
        ) : null}
        {configured && !signedIn ? (
          <p className="rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
            Sign in to start a follow room.
          </p>
        ) : null}
        {state.message ? (
          <p className="rounded-compact border border-line bg-soft p-3 text-sm font-semibold text-muted">
            {state.message}
          </p>
        ) : null}
        {state.error ? (
          <p className="rounded-compact border border-red/30 bg-red/10 p-3 text-sm font-semibold text-red">
            {state.error}
          </p>
        ) : null}
      </div>
    </section>
  )
}

function isFollowRoomActiveState(
  state: FollowRoomOperatorState,
): state is Extract<
  FollowRoomOperatorState,
  { status: 'active' | 'publishing' | 'ending' }
> {
  return (
    state.status === 'active' ||
    state.status === 'publishing' ||
    state.status === 'ending'
  )
}

function getFollowRoomJoinUrl(joinCode: string): string {
  if (typeof window === 'undefined') {
    return `/follow?code=${encodeURIComponent(joinCode)}`
  }

  const url = new URL('/follow', window.location.origin)
  url.searchParams.set('code', joinCode)

  return url.toString()
}

function getFollowRoomExpiresAt(anchor: Date): string {
  return new Date(anchor.getTime() + followRoomExpiryHours * 60 * 60 * 1000).toISOString()
}

function formatFollowRoomJoinUrl(joinUrl: string): string {
  try {
    const url = new URL(joinUrl)
    return `${url.host}${url.pathname}${url.search}`
  } catch {
    return joinUrl
  }
}

function formatFollowRoomTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function getFollowRoomErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Follow room action failed.'
}

function ModeToggle({
  hasTemporaryContent,
  mode,
  onModeChange,
}: {
  hasTemporaryContent: boolean
  mode: 'playlist' | 'source-browse'
  onModeChange: (mode: 'playlist' | 'source-browse') => void
}) {
  const options = [
    {
      icon: <BookOpen aria-hidden="true" size={13} />,
      label: hasTemporaryContent ? 'Return' : 'Browse',
      mode: 'source-browse' as const,
      title: hasTemporaryContent
        ? 'Return to the last Browse position'
        : 'Browse the current source in order',
    },
    {
      icon: <ListMusic aria-hidden="true" size={13} />,
      label: 'Playlist',
      mode: 'playlist' as const,
      title: 'Advance through the prepared playlist',
    },
  ]

  return (
    <div
      aria-label="Presentation mode"
      className="inline-flex rounded-compact border border-line bg-surface p-0.5"
      role="group"
    >
      {options.map((option) => {
        const active = option.mode === mode && !hasTemporaryContent
        const temporaryBrowseReturn =
          hasTemporaryContent && option.mode === 'source-browse'

        return (
          <button
            aria-pressed={active}
            className={[
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-compact border px-1.5 text-xs font-semibold transition-colors lg:h-6',
              active
                ? 'border-blue/45 bg-blue/15 text-ink'
                : temporaryBrowseReturn
                  ? 'border-saffron/55 bg-saffron/15 text-ink hover:bg-saffron/20'
                  : 'border-transparent text-muted hover:bg-soft hover:text-ink',
            ].join(' ')}
            key={option.mode}
            onClick={() => onModeChange(option.mode)}
            title={option.title}
            type="button"
          >
            {option.icon}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function SlideTextSummary({
  display,
  frame,
}: {
  display: PresenterDisplaySettings
  frame: PresentationFrame | null
}) {
  const visibleLines = frame ? getVisibleLines(frame.blocks, display) : null
  const arabicLines = visibleLines?.arabic ?? []
  const readableLines = [
    ...(visibleLines?.announcements ?? []),
    ...(visibleLines?.primary ?? []),
    ...(visibleLines?.translations ?? []),
    ...(visibleLines?.instructions ?? []),
  ]
  const maximumSummaryLines = 4
  let visibleArabicLines = arabicLines.slice(
    0,
    readableLines.length > 0 ? 2 : maximumSummaryLines,
  )
  const visibleReadableLines = readableLines.slice(
    0,
    maximumSummaryLines - visibleArabicLines.length,
  )
  const unusedSummaryLineCount =
    maximumSummaryLines - visibleArabicLines.length - visibleReadableLines.length

  if (unusedSummaryLineCount > 0 && arabicLines.length > visibleArabicLines.length) {
    visibleArabicLines = arabicLines.slice(
      0,
      visibleArabicLines.length + unusedSummaryLineCount,
    )
  }

  const hiddenSummaryLineCount =
    arabicLines.length +
    readableLines.length -
    visibleArabicLines.length -
    visibleReadableLines.length

  return (
    <div
      className="grid gap-2 overflow-hidden rounded-compact border border-line bg-surface p-2"
      data-slide-text-summary="true"
    >
      <p className="text-xs font-bold uppercase text-muted">Slide text</p>
      {arabicLines.length || readableLines.length ? (
        <div className="grid gap-1.5">
          {visibleArabicLines.map((line) => (
            <p
              className="line-clamp-2 font-arabic text-base font-semibold leading-snug text-ink"
              dir="rtl"
              key={line.id}
              lang={line.language}
            >
              {line.text}
              {line.referenceMarker ? (
                <span className="mr-2 text-[0.72em] text-muted">
                  {line.referenceMarker}
                </span>
              ) : null}
            </p>
          ))}
          {visibleReadableLines.map((line) => (
            <p
              className="line-clamp-2 text-sm font-semibold leading-snug text-ink"
              dir={line.direction === 'auto' ? undefined : line.direction}
              key={line.id}
              lang={line.language}
            >
              {line.text}
              {'referenceLabel' in line && line.referenceLabel ? (
                <span className="ml-1 text-xs text-muted">{line.referenceLabel}</span>
              ) : null}
            </p>
          ))}
          {hiddenSummaryLineCount > 0 ? (
            <p className="text-xs font-semibold text-muted">
              +{hiddenSummaryLineCount} more slide lines
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm font-semibold text-muted">No slide text visible.</p>
      )}
    </div>
  )
}

function haveSameSearchResults(
  left: readonly PresenterSearchResult[],
  right: readonly PresenterSearchResult[],
): boolean {
  if (left.length !== right.length) {
    return false
  }

  return left.every((leftResult, index) => {
    const rightResult = right[index]

    return (
      rightResult?.item.id === leftResult.item.id &&
      rightResult.matchedFields.join('|') === leftResult.matchedFields.join('|')
    )
  })
}

function OperatorHelpPopover({ onClose }: { onClose: () => void }) {
  return (
    <section
      aria-label="Operator help"
      className="fixed left-4 right-4 top-20 z-40 max-h-[min(760px,calc(100svh-6rem))] overflow-y-auto rounded-panel border border-line bg-surface p-3 text-ink shadow-2xl sm:left-5 sm:right-auto sm:top-16 sm:w-[min(420px,calc(100vw-40px))]"
      data-operator-help-popover="true"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Help</p>
          <h2 className="text-sm font-bold">Wilayah Presenter help</h2>
          <p className="mt-1 max-w-[42ch] text-xs font-semibold text-muted">
            Help for running screens. Nothing here appears on the live output.
          </p>
        </div>
        <Button aria-label="Close help" onClick={onClose} size="icon" title="Close help">
          <X aria-hidden="true" size={16} />
        </Button>
      </div>

      <div className="mt-4 grid gap-3 text-sm">
        <section>
          <h3 className="text-sm font-bold">What is Wilayah Presenter?</h3>
          <p className="mt-1 border-l-2 border-line pl-2.5 text-xs font-semibold leading-relaxed text-muted">
            A live presentation console for majlis, mosque, and program screens. The
            projector or stream uses a separate output window.
          </p>
        </section>

        <section>
          <h3 className="text-sm font-bold">How to use it</h3>
          <ol className="mt-1 grid gap-1.5 border-l-2 border-line pl-2.5 text-xs font-semibold leading-relaxed text-muted">
            {operatorHelpQuickStartSteps.map((step, index) => (
              <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2" key={step}>
                <span className="font-bold text-ink">{index + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
          More help
        </p>
        <div className="mt-2 divide-y divide-line">
          {operatorHelpDetailSections.map((section) => (
            <details className="group" key={section.title}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 text-left">
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-xs font-semibold leading-snug text-muted">
                    {section.summary}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <dl className="grid gap-2 pb-3 pl-2.5">
                {section.items.map((item) => (
                  <div key={item.title}>
                    <dt className="text-xs font-bold text-ink">{item.title}</dt>
                    <dd className="mt-0.5 text-xs font-semibold leading-relaxed text-muted">
                      {item.description}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      </div>

      <details className="group mt-4 border-t border-line pt-3">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
          Keyboard shortcuts
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="mt-3 grid gap-3">
          {presenterHotkeyHelpGroups.map((group) => (
            <section key={group.title}>
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                {group.title}
              </h4>
              <div className="mt-1.5 grid gap-1.5">
                {group.items.map((item) => (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm"
                    key={`${group.title}:${item.label}`}
                  >
                    <span className="min-w-0 text-muted">{item.label}</span>
                    <span className="flex items-center gap-1">
                      {item.keys.map((key, index) => (
                        <Fragment key={`${item.label}:${key}:${index}`}>
                          {index > 0 ? (
                            <span className="text-xs font-bold text-muted">+</span>
                          ) : null}
                          <Kbd>{key}</Kbd>
                        </Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </details>
    </section>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-compact border border-line bg-soft px-2 py-1 text-[11px] font-bold leading-none text-ink shadow-sm">
      {children}
    </kbd>
  )
}

function CollapsibleOperatorSection({
  ariaLabel,
  children,
  className,
  desktopHeader = true,
  eyebrow,
  onToggle,
  open,
  title,
}: {
  ariaLabel: string
  children: ReactNode
  className?: string
  desktopHeader?: boolean
  eyebrow: string
  onToggle: () => void
  open: boolean
  title: string
}) {
  return (
    <Panel className={className} aria-label={ariaLabel}>
      <button
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left lg:hidden"
        onClick={onToggle}
        type="button"
      >
        <span className="min-w-0">
          <span className="block text-xs font-bold uppercase text-muted">{eyebrow}</span>
          <span className="block truncate text-base font-bold text-ink">{title}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={[
            'size-5 shrink-0 text-muted transition-transform',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {desktopHeader ? (
        <div className="hidden lg:block">
          <SectionHeading eyebrow={eyebrow} title={title} />
        </div>
      ) : null}

      <div
        className={[open ? 'flex' : 'hidden', 'min-h-0 flex-1 flex-col lg:flex'].join(
          ' ',
        )}
      >
        {children}
      </div>
    </Panel>
  )
}

function PreviewNavigationControls({
  nextContent,
  onNext,
  onPrevious,
  previousContent,
}: {
  nextContent: ContentItem | null
  onNext: () => void
  onPrevious: () => void
  previousContent: ContentItem | null
}) {
  return (
    <div className="flex w-full min-w-0 shrink-0 items-stretch gap-1.5 sm:w-auto">
      <PreviewStepButton
        direction="previous"
        item={previousContent}
        onClick={onPrevious}
      />
      <PreviewStepButton direction="next" item={nextContent} onClick={onNext} primary />
    </div>
  )
}

function PreviewStepButton({
  direction,
  item,
  onClick,
  primary = false,
}: {
  direction: 'previous' | 'next'
  item: ContentItem | null
  onClick: () => void
  primary?: boolean
}) {
  const label = direction === 'previous' ? 'Previous' : 'Next'
  const itemTitle = item
    ? getShortContentTitle(item)
    : direction === 'previous'
      ? 'Start'
      : 'End'
  const previewText = item ? buildPresenterContentPreviewText(item) : null
  const originalPreview = previewText?.originalText || itemTitle

  return (
    <Button
      aria-label={
        item && previewText
          ? `${label}: ${item.title}. ${previewText.originalText} ${previewText.translationText}`
          : `${label}: no item`
      }
      className="h-14 min-w-0 flex-1 justify-start gap-1 overflow-hidden px-1.5 py-1 sm:w-44 sm:flex-none sm:px-2"
      disabled={!item}
      intent={primary ? 'primary' : 'secondary'}
      onClick={onClick}
      title={
        item && previewText
          ? `${label}\n${previewText.hoverText}`
          : `No ${label.toLowerCase()} item`
      }
      type="button"
    >
      {direction === 'previous' ? (
        <ArrowLeft aria-hidden="true" className="shrink-0" size={15} />
      ) : null}
      <span className="min-w-0 max-w-full flex-1 overflow-hidden text-left leading-tight">
        <span className="block max-w-full truncate text-[9px] font-bold uppercase opacity-65">
          {label}
        </span>
        <span className="block max-w-full truncate text-[10px] font-bold sm:text-[11px]">
          {itemTitle}
        </span>
        {item ? (
          <span
            className={[
              'block max-w-full truncate text-[10px] font-semibold opacity-75',
              previewText && isRtlPreviewText(previewText.originalDirection)
                ? 'font-arabic text-right'
                : '',
            ].join(' ')}
            dir={
              previewText?.originalDirection === 'auto'
                ? undefined
                : previewText?.originalDirection
            }
            lang={previewText?.originalLanguage}
          >
            {originalPreview}
          </span>
        ) : null}
      </span>
      {direction === 'next' ? (
        <ArrowRight aria-hidden="true" className="shrink-0" size={15} />
      ) : null}
    </Button>
  )
}

function PreviewRailActions({
  chorusContent,
  onReturnFromChorus,
  onShowChorus,
  returnContent,
}: {
  chorusContent: ContentItem | null
  onReturnFromChorus: () => void
  onShowChorus: () => void
  returnContent: ContentItem | null
}) {
  if (!returnContent && !chorusContent) {
    return null
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-line pt-2">
      {returnContent ? (
        <Button onClick={onReturnFromChorus} size="sm" type="button">
          <ArrowLeft aria-hidden="true" size={15} />
          Back to {getShortContentTitle(returnContent)}
        </Button>
      ) : null}
      {chorusContent ? (
        <Button onClick={onShowChorus} size="sm" type="button">
          <ListMusic aria-hidden="true" size={15} />
          Chorus
        </Button>
      ) : null}
    </div>
  )
}

const toolSectionOptions: ReadonlyArray<{
  id: ToolSectionId
  title: string
  description: string
  icon: ReactNode
}> = [
  {
    id: 'playlist',
    title: 'Playlist',
    description: 'Prepared queue',
    icon: <ListMusic aria-hidden="true" size={14} />,
  },
  {
    id: 'display',
    title: 'Display',
    description: 'Layout and text fit',
    icon: <Type aria-hidden="true" size={14} />,
  },
  {
    id: 'recitations',
    title: 'Recitations',
    description: 'Noha, matam, marshiya',
    icon: <BookOpen aria-hidden="true" size={14} />,
  },
  {
    id: 'announcements',
    title: 'Announcements',
    description: 'Quick text and alerts',
    icon: <FilePlus2 aria-hidden="true" size={14} />,
  },
]

function OperatorToolsPanel({
  activeIndex,
  activeFrame,
  activeSection,
  activeTemplate,
  automaticBackgroundAsset,
  automaticTemplate,
  backgroundAssetCatalog,
  backgroundAssetOptions,
  canSaveCustomContent,
  canSaveDeck,
  createTemporaryCustomContent,
  createTemporaryDeckResult,
  customContentTemplates,
  customContentSaveMessage,
  inlineEditActiveLineId,
  inlineEditBackgroundPickerOpen,
  inlineEditPrototypeVariant,
  mode,
  onAddDeckSetToPlaylist,
  onDeleteCustomContent,
  onAddCustomContentToPlaylist,
  onInlineEditClear,
  onPresentCustomContentNow,
  onPresentDeckSetNow,
  onRemove,
  onSaveCustomContent,
  onSaveDeck,
  saveDeckMessage,
  onSaveCustomTemplate,
  onSectionChange,
  onSelect,
  onToggleInlineEditBackgroundPicker,
  presenter,
  queue,
  savedCustomContent,
  savedDecks,
  selectedBackgroundAsset,
  onDeleteCustomTemplate,
}: {
  activeIndex: number
  activeFrame: PresentationFrame | null
  activeSection: ToolSectionId
  activeTemplate: ResolvedDisplayTemplate | null
  automaticBackgroundAsset: BackgroundAsset | null
  automaticTemplate: ResolvedDisplayTemplate | null
  backgroundAssetCatalog: BackgroundAssetCatalogState
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  canSaveCustomContent: boolean
  canSaveDeck: boolean
  createTemporaryCustomContent: (input: CustomContentDraftInput) => ContentItem
  createTemporaryDeckResult: (draft: DeckSetDraft) => DeckBuilderSaveResult
  customContentTemplates: readonly CustomContentTemplate[]
  customContentSaveMessage: string
  inlineEditActiveLineId: string | null
  inlineEditBackgroundPickerOpen: boolean
  inlineEditPrototypeVariant: InlineEditPrototypeVariant
  mode: 'playlist' | 'source-browse'
  onAddDeckSetToPlaylist: (
    items: readonly ContentItem[],
    preferredOutputLook: OutputLookKind,
  ) => void
  onAddCustomContentToPlaylist: (
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ) => void
  onDeleteCustomContent: (id: string) => Promise<void> | void
  onDeleteCustomTemplate: (id: string) => void
  onInlineEditClear: () => void
  onPresentCustomContentNow: (
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ) => void
  onPresentDeckSetNow: (item: ContentItem, preferredOutputLook: OutputLookKind) => void
  onRemove: (entryId: string) => void
  onSaveCustomContent: (
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ) => ContentItem | Promise<ContentItem>
  onSaveDeck: (
    draft: DeckSetDraft,
    options?: { rawText?: string },
  ) => DeckBuilderSaveResult | Promise<DeckBuilderSaveResult>
  saveDeckMessage: string
  onSaveCustomTemplate: (
    input: CustomContentTemplateInput,
    options?: CustomContentTemplateSaveOptions,
  ) => CustomContentTemplate
  onSectionChange: (section: ToolSectionId) => void
  onSelect: (index: number) => void
  onToggleInlineEditBackgroundPicker: () => void
  presenter: ReturnType<typeof usePresenterSession>
  queue: ReturnType<typeof usePresenterSession>['state']['queue']
  savedCustomContent: readonly CustomContentDraft[]
  savedDecks: readonly DeckSetDraft[]
  selectedBackgroundAsset: BackgroundAsset | null
}) {
  const sectionRefs = useRef<Record<ToolSectionId, HTMLElement | null>>({
    playlist: null,
    display: null,
    recitations: null,
    announcements: null,
  })
  const toolsBodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollToolSectionIntoView(activeSection)
  }, [activeSection])

  function scrollToolSectionIntoView(section: ToolSectionId): void {
    const sectionElement = sectionRefs.current[section]
    const scrollElement = toolsBodyRef.current
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 'auto'
      : 'smooth'

    if (!sectionElement || !scrollElement) {
      return
    }

    if (scrollElement.scrollHeight <= scrollElement.clientHeight + 1) {
      sectionElement.scrollIntoView({
        behavior,
        block: 'start',
      })
      return
    }

    const sectionTop =
      sectionElement.getBoundingClientRect().top -
      scrollElement.getBoundingClientRect().top +
      scrollElement.scrollTop

    scrollElement.scrollTo({
      top: Math.max(sectionTop, 0),
      behavior,
    })
  }

  function selectToolSection(section: ToolSectionId): void {
    onSectionChange(section)
    window.requestAnimationFrame(() => scrollToolSectionIntoView(section))
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col lg:mt-0">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Tools
          </p>
          <h2 className="truncate text-sm font-bold text-ink">
            {toolSectionOptions.find((section) => section.id === activeSection)?.title ??
              'Operator tools'}
          </h2>
        </div>
        <nav
          aria-label="Tool table of contents"
          className="flex shrink-0 items-center gap-1 rounded-compact border border-line bg-soft p-1"
        >
          {toolSectionOptions.map((section) => (
            <button
              aria-label={`${section.title}: ${section.description}`}
              aria-pressed={activeSection === section.id}
              className={[
                'grid size-7 cursor-pointer place-items-center rounded-[6px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
                activeSection === section.id
                  ? 'bg-ink text-surface'
                  : 'text-muted hover:bg-surface hover:text-ink',
              ].join(' ')}
              data-tool-section-trigger={section.id}
              key={section.id}
              onClick={() => selectToolSection(section.id)}
              title={`${section.title}: ${section.description}`}
              type="button"
            >
              {section.icon}
              <span className="sr-only">{section.title}</span>
            </button>
          ))}
        </nav>
      </div>

      <div
        className="max-h-[48svh] min-h-0 flex-1 overflow-y-auto pr-1 scroll-smooth lg:max-h-[calc(100svh-420px)]"
        data-operator-tools-body="true"
        ref={toolsBodyRef}
      >
        <div className="grid gap-3">
          <ToolSection
            description="Build and adjust the mixed-source queue for the program."
            id="playlist"
            sectionRef={(node) => {
              sectionRefs.current.playlist = node
            }}
            title="Playlist"
          >
            <PlaylistPanel
              activeIndex={activeIndex}
              mode={mode}
              onRemove={onRemove}
              onSelect={onSelect}
              queue={queue}
            />
          </ToolSection>

          <ToolSection
            description="Tune layout, visual style, colors, and text fit."
            id="display"
            sectionRef={(node) => {
              sectionRefs.current.display = node
            }}
            title="Display"
          >
            {inlineEditPrototypeVariant === 'off' ? (
              <DisplaySettingsPanel
                activeFrame={activeFrame}
                automaticBackgroundAsset={automaticBackgroundAsset}
                automaticTemplate={automaticTemplate}
                backgroundAssetCatalog={backgroundAssetCatalog}
                backgroundAssetOptions={backgroundAssetOptions}
                presenter={presenter}
                selectedBackgroundAsset={selectedBackgroundAsset}
                template={activeTemplate}
              />
            ) : (
              <InlineEditPrototypeToolsPanel
                activeLineId={inlineEditActiveLineId}
                automaticBackgroundAsset={automaticBackgroundAsset}
                backgroundAssetOptions={backgroundAssetOptions}
                backgroundPickerOpen={inlineEditBackgroundPickerOpen}
                display={presenter.state.display}
                onClear={onInlineEditClear}
                onDisplayChange={presenter.setDisplay}
                onSetOutputLook={presenter.setOutputLook}
                onToggleBackgroundPicker={onToggleInlineEditBackgroundPicker}
                variant={inlineEditPrototypeVariant}
              />
            )}
          </ToolSection>

          <ToolSection
            description="Create noha, matam, marshiya, and qasida slide sets."
            id="recitations"
            sectionRef={(node) => {
              sectionRefs.current.recitations = node
            }}
            title="Recitations"
          >
            <DeckBuilderPanel
              canSaveDeck={canSaveDeck}
              createTemporaryDeckResult={createTemporaryDeckResult}
              onAddSetToPlaylist={onAddDeckSetToPlaylist}
              onPresentSetNow={onPresentDeckSetNow}
              onSaveDeck={onSaveDeck}
              saveDeckUnavailableMessage={saveDeckMessage}
              savedDecks={savedDecks}
            />
          </ToolSection>

          <ToolSection
            description="Prepare quick alerts, custom text, and lecture notes."
            id="announcements"
            sectionRef={(node) => {
              sectionRefs.current.announcements = node
            }}
            title="Announcements"
          >
            <CustomContentPanel
              canSaveContent={canSaveCustomContent}
              createTemporaryContent={createTemporaryCustomContent}
              onAddToPlaylist={onAddCustomContentToPlaylist}
              onDeleteSavedContent={onDeleteCustomContent}
              onDeleteTemplate={onDeleteCustomTemplate}
              onPresentNow={onPresentCustomContentNow}
              onSave={onSaveCustomContent}
              onSaveTemplate={onSaveCustomTemplate}
              saveContentUnavailableMessage={customContentSaveMessage}
              savedContent={savedCustomContent}
              templates={customContentTemplates}
            />
          </ToolSection>
        </div>
      </div>
    </div>
  )
}

function ToolSection({
  children,
  description,
  id,
  sectionRef,
  title,
}: {
  children: ReactNode
  description: string
  id: ToolSectionId
  sectionRef: (node: HTMLElement | null) => void
  title: string
}) {
  return (
    <section
      className="scroll-mt-3 overflow-hidden rounded-panel border border-line bg-surface"
      data-tool-section={id}
      ref={sectionRef}
    >
      <div className="border-b border-line bg-soft px-3 py-2">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <p className="mt-0.5 text-xs font-semibold text-muted">{description}</p>
      </div>
      <div className="p-2.5">{children}</div>
    </section>
  )
}

interface PresenterPreviewStripDragState {
  isDragging: boolean
  pointerId: number | null
  startScrollLeft: number
  startX: number
  startY: number
  suppressClick: boolean
}

function PresenterPreviewStrip({
  mode,
  onItemSelect,
  onLoadEarlier,
  onLoadLater,
  strip,
}: {
  mode: 'playlist' | 'source-browse'
  onItemSelect: (item: PresenterPreviewStripItem) => void
  onLoadEarlier: () => void
  onLoadLater: () => void
  strip: {
    hasEarlier: boolean
    hasLater: boolean
    items: readonly PresenterPreviewStripItem[]
  }
}) {
  const stripRef = useRef<HTMLDivElement | null>(null)
  const currentItemRef = useRef<HTMLButtonElement | null>(null)
  const lastCenteredItemIdRef = useRef<string | null>(null)
  const dragStateRef = useRef<PresenterPreviewStripDragState>({
    isDragging: false,
    pointerId: null,
    startScrollLeft: 0,
    startX: 0,
    startY: 0,
    suppressClick: false,
  })
  const ariaLabel =
    mode === 'playlist' ? 'Playlist preview strip' : 'Browse preview strip'
  const currentItemId = strip.items.find((item) => item.current)?.id ?? null

  useEffect(() => {
    if (!currentItemId || lastCenteredItemIdRef.current === currentItemId) {
      return
    }

    lastCenteredItemIdRef.current = currentItemId
    currentItemRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [currentItemId])

  if (!strip.items.length) {
    return null
  }

  function handleStripWheel(event: WheelEvent<HTMLDivElement>): void {
    const horizontalDelta =
      Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey
        ? event.deltaX || event.deltaY
        : 0

    if (horizontalDelta === 0) {
      return
    }

    const stripElement = event.currentTarget
    const previousScrollLeft = stripElement.scrollLeft
    stripElement.scrollLeft += horizontalDelta

    if (stripElement.scrollLeft !== previousScrollLeft) {
      event.preventDefault()
    }
  }

  function handleStripPointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.button !== 0) {
      return
    }

    dragStateRef.current = {
      isDragging: false,
      pointerId: event.pointerId,
      startScrollLeft: event.currentTarget.scrollLeft,
      startX: event.clientX,
      startY: event.clientY,
      suppressClick: false,
    }
  }

  function handleStripPointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    const dragState = dragStateRef.current

    if (dragState.pointerId !== event.pointerId) {
      return
    }

    const deltaX = event.clientX - dragState.startX
    const deltaY = event.clientY - dragState.startY

    if (!dragState.isDragging) {
      if (Math.abs(deltaX) < 6 || Math.abs(deltaX) < Math.abs(deltaY)) {
        return
      }

      dragState.isDragging = true
      dragState.suppressClick = true

      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
    }

    event.currentTarget.scrollLeft = dragState.startScrollLeft - deltaX
    event.preventDefault()
  }

  function handleStripPointerEnd(event: ReactPointerEvent<HTMLDivElement>): void {
    const dragState = dragStateRef.current

    if (dragState.pointerId !== event.pointerId) {
      return
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    dragState.pointerId = null
    dragState.isDragging = false
    window.setTimeout(() => {
      dragState.suppressClick = false
    }, 0)
  }

  function handleStripItemClick(
    event: MouseEvent<HTMLButtonElement>,
    item: PresenterPreviewStripItem,
  ): void {
    if (dragStateRef.current.suppressClick) {
      event.preventDefault()
      event.stopPropagation()
      return
    }

    onItemSelect(item)
  }

  return (
    <div className="mt-2 min-w-0 border-t border-line pt-2">
      <div
        aria-label={ariaLabel}
        className="flex min-w-0 touch-pan-x select-none items-stretch gap-2 overflow-x-auto overscroll-x-contain scroll-smooth pb-1"
        data-presenter-preview-strip="true"
        onPointerCancel={handleStripPointerEnd}
        onPointerDown={handleStripPointerDown}
        onPointerMove={handleStripPointerMove}
        onPointerUp={handleStripPointerEnd}
        onWheel={handleStripWheel}
        ref={stripRef}
      >
        {strip.hasEarlier ? (
          <Button
            aria-label="Load earlier preview items"
            className="h-[92px] shrink-0 self-stretch"
            onClick={onLoadEarlier}
            size="icon"
            title="Load earlier items"
            type="button"
          >
            <ArrowLeft aria-hidden="true" size={17} />
          </Button>
        ) : null}
        {strip.items.map((item) => {
          const originalPreview = item.previewText.originalText || item.title
          const supportingText =
            item.previewText.translationText || item.summary || item.sourceLabel

          return (
            <button
              aria-current={item.current ? 'true' : undefined}
              aria-label={`Show ${item.title}. ${originalPreview}. ${supportingText}`}
              className={[
                'h-[92px] w-44 min-w-0 shrink-0 cursor-pointer overflow-hidden rounded-compact border px-2.5 py-2 text-left transition-[background-color,border-color,box-shadow,color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron sm:w-52',
                item.current
                  ? 'border-ink bg-ink text-surface shadow-sm motion-safe:animate-[presenter-preview-tile-change_260ms_ease-out]'
                  : 'border-line bg-surface text-ink hover:border-saffron hover:bg-soft',
              ].join(' ')}
              data-presenter-preview-strip-current={item.current ? 'true' : undefined}
              draggable={false}
              key={item.id}
              onClick={(event) => handleStripItemClick(event, item)}
              ref={item.current ? currentItemRef : undefined}
              title={item.previewText.hoverText}
              type="button"
            >
              <span
                className={[
                  'block max-w-full truncate text-[10px] font-bold uppercase',
                  item.current ? 'text-surface/65' : 'text-muted',
                ].join(' ')}
              >
                {item.sourceLabel}
              </span>
              <span
                className={[
                  'mt-1 block h-[34px] max-w-full overflow-hidden text-ellipsis break-words text-[12px] font-bold leading-tight line-clamp-2',
                  isRtlPreviewText(item.previewText.originalDirection)
                    ? 'font-arabic text-right text-[13px]'
                    : '',
                ].join(' ')}
                dir={
                  item.previewText.originalDirection === 'auto'
                    ? undefined
                    : item.previewText.originalDirection
                }
                lang={item.previewText.originalLanguage}
              >
                {originalPreview}
              </span>
              <span
                className={[
                  'mt-0.5 block max-w-full truncate text-[11px] font-semibold',
                  item.current ? 'text-surface/70' : 'text-muted',
                ].join(' ')}
                dir={
                  item.previewText.translationDirection === 'auto'
                    ? undefined
                    : item.previewText.translationDirection
                }
                lang={item.previewText.translationLanguage}
              >
                {supportingText}
              </span>
            </button>
          )
        })}
        {strip.hasLater ? (
          <Button
            aria-label="Load later preview items"
            className="h-[92px] shrink-0 self-stretch"
            onClick={onLoadLater}
            size="icon"
            title="Load later items"
            type="button"
          >
            <ArrowRight aria-hidden="true" size={17} />
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function PlaylistPanel({
  activeIndex,
  mode,
  onRemove,
  onSelect,
  queue,
}: {
  activeIndex: number
  mode: 'playlist' | 'source-browse'
  onRemove: (entryId: string) => void
  onSelect: (index: number) => void
  queue: ReturnType<typeof usePresenterSession>['state']['queue']
}) {
  return (
    <div className="min-h-0">
      {queue.length ? (
        <div className="grid gap-2">
          {queue.map((entry, index) => {
            const active = mode === 'playlist' && index === activeIndex

            return (
              <div
                className={[
                  'grid cursor-pointer grid-cols-[1fr_auto] items-center gap-2 rounded-panel border p-3 transition',
                  active
                    ? 'border-blue/45 bg-blue/15 text-ink hover:border-blue/55 hover:bg-blue/20'
                    : 'border-line bg-surface hover:border-saffron hover:bg-soft',
                ].join(' ')}
                key={entry.id}
                onClick={() => onSelect(index)}
              >
                <button
                  className="min-w-0 cursor-pointer text-left"
                  onClick={() => onSelect(index)}
                  type="button"
                >
                  <span className="block text-xs font-bold text-red">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="block truncate text-sm font-bold">{entry.title}</span>
                  <span className="block truncate text-sm text-muted">
                    {entry.sourceLabel}
                  </span>
                </button>
                <Button
                  aria-label={`Remove ${entry.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onRemove(entry.id)
                  }}
                  size="icon"
                  title={`Remove ${entry.title}`}
                >
                  <Trash2 aria-hidden="true" size={16} />
                </Button>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="rounded-panel border border-dashed border-line bg-surface p-4 text-sm font-semibold text-muted">
          Add search results here when tonight needs a prepared order.
        </p>
      )}
    </div>
  )
}

function DisplaySettingsPanel({
  activeFrame,
  automaticBackgroundAsset,
  automaticTemplate,
  backgroundAssetCatalog,
  backgroundAssetOptions,
  presenter,
  selectedBackgroundAsset,
  template,
}: {
  activeFrame: PresentationFrame | null
  automaticBackgroundAsset: BackgroundAsset | null
  automaticTemplate: ResolvedDisplayTemplate | null
  backgroundAssetCatalog: BackgroundAssetCatalogState
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  presenter: ReturnType<typeof usePresenterSession>
  selectedBackgroundAsset: BackgroundAsset | null
  template: ResolvedDisplayTemplate | null
}) {
  const display = presenter.state.display
  const textFitGroups = getTextFitGroupVisibility(activeFrame, display)
  const templateFamilies = builtInDisplayTemplateCatalog.families
  const [stylePickerOpen, setStylePickerOpen] = useState(false)
  const [styleCatalogExpanded, setStyleCatalogExpanded] = useState(false)
  const [styleSearchTerm, setStyleSearchTerm] = useState('')
  const stylePickerRef = useRef<HTMLElement>(null)
  const automaticTemplateTitle = automaticTemplate?.family.title ?? 'Built-in default'
  const automaticTemplateMeta = display.templateFamilyId
    ? 'Source default'
    : automaticTemplateTitle
  const automaticTemplateTheme = automaticTemplate?.family
    ? getDisplayTemplateFamilyTheme(automaticTemplate.family)
    : null
  const activeTemplateFamily = template?.family ?? automaticTemplate?.family ?? null
  const activeTemplateTheme = activeTemplateFamily
    ? getDisplayTemplateFamilyTheme(activeTemplateFamily)
    : automaticTemplateTheme
  const activeTemplateName = display.templateFamilyId
    ? (activeTemplateFamily?.title ?? 'Manual style')
    : `Automatic: ${automaticTemplateTitle}`
  const recommendedTemplateFamilies = getRecommendedTemplateFamilies({
    activeFamily: display.templateFamilyId ? activeTemplateFamily : null,
    automaticFamily: automaticTemplate?.family ?? null,
    families: templateFamilies,
  })
  const visibleTemplateFamilies = styleCatalogExpanded
    ? filterTemplateFamilies(templateFamilies, styleSearchTerm)
    : recommendedTemplateFamilies

  useEffect(() => {
    if (!stylePickerOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        event.target instanceof Node &&
        !stylePickerRef.current?.contains(event.target)
      ) {
        setStylePickerOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [stylePickerOpen])

  return (
    <div className="space-y-4">
      <section
        className="rounded-panel border border-line bg-surface p-3"
        ref={stylePickerRef}
      >
        <div className="grid gap-3 sm:grid-cols-[104px_minmax(0,1fr)_auto] sm:items-center">
          <TemplateThumbnail theme={activeTemplateTheme} />
          <div className="min-w-0">
            <h2 className="text-sm font-bold">Visual style</h2>
            <p className="mt-1 truncate text-sm font-bold">{activeTemplateName}</p>
            <p className="mt-1 text-xs font-semibold text-muted">
              Built-in style. You can use it as a starting point, but it cannot be edited
              directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button
              intent="secondary"
              onClick={() => setStylePickerOpen((open) => !open)}
              size="sm"
            >
              {stylePickerOpen ? 'Close' : 'Change'}
            </Button>
            {display.templateFamilyId ? (
              <Button
                intent="quiet"
                onClick={() => presenter.setDisplay({ templateFamilyId: null })}
                size="sm"
              >
                Use automatic
              </Button>
            ) : null}
          </div>
        </div>

        {stylePickerOpen ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                {styleCatalogExpanded ? 'All styles' : 'Recommended'}
              </p>
              <Button
                intent="quiet"
                onClick={() => {
                  setStyleCatalogExpanded((expanded) => !expanded)
                  setStyleSearchTerm('')
                }}
                size="sm"
              >
                {styleCatalogExpanded ? 'Show recommended' : 'View all'}
              </Button>
            </div>
            {styleCatalogExpanded ? (
              <input
                aria-label="Search visual styles"
                className="h-9 w-full rounded-compact border border-line bg-surface px-3 text-sm font-semibold text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
                onChange={(event) => setStyleSearchTerm(event.target.value)}
                placeholder="Search styles"
                value={styleSearchTerm}
              />
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              <TemplateChoice
                active={!display.templateFamilyId}
                description="Best match for the current source or work."
                meta={automaticTemplateMeta}
                onClick={() => presenter.setDisplay({ templateFamilyId: null })}
                theme={automaticTemplateTheme}
                title="Automatic"
              />
              {visibleTemplateFamilies.map((family) => (
                <TemplateChoice
                  active={family.id === display.templateFamilyId}
                  description={family.description ?? 'Built-in display style.'}
                  key={family.id}
                  meta={family.purposeLabel ?? formatTemplateTags(family.tags)}
                  onClick={() => presenter.setDisplay({ templateFamilyId: family.id })}
                  theme={getDisplayTemplateFamilyTheme(family)}
                  title={family.title}
                />
              ))}
            </div>
            {visibleTemplateFamilies.length === 0 ? (
              <p className="rounded-compact border border-dashed border-line bg-soft p-3 text-sm font-semibold text-muted">
                No styles match that search.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="rounded-panel border border-line bg-surface p-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Square aria-hidden="true" size={16} />
            Background color
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            Fill the actual output page behind the text box.
          </p>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {presenterBackgroundColorPresets.map((preset) => (
            <BackgroundColorChoice
              active={
                preset.color
                  ? display.outputBackgroundColor === preset.color
                  : !display.outputBackgroundColor
              }
              key={preset.id}
              onClick={() =>
                presenter.setDisplay({
                  outputBackgroundColor: preset.color,
                })
              }
              preset={preset}
              theme={activeTemplateTheme}
            />
          ))}
        </div>
      </section>

      <section className="rounded-panel border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <ImageIcon aria-hidden="true" size={16} />
              Background image
            </h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              Approved assets from the background catalog.
            </p>
          </div>
          {display.backgroundAssetMode !== 'automatic' || display.backgroundAssetId ? (
            <Button
              intent="quiet"
              onClick={() =>
                presenter.setDisplay({
                  backgroundAssetId: null,
                  backgroundAssetMode: 'automatic',
                })
              }
              size="sm"
            >
              <Sparkles aria-hidden="true" size={15} />
              Auto
            </Button>
          ) : null}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <BackgroundAssetChoice
            active={
              !display.outputBackgroundColor &&
              display.backgroundAssetMode === 'automatic'
            }
            asset={automaticBackgroundAsset ?? undefined}
            dataKey="automatic"
            meta={
              automaticBackgroundAsset
                ? `Now: ${automaticBackgroundAsset.title}`
                : 'Falls back to style'
            }
            onClick={() =>
              presenter.setDisplay({
                backgroundAssetId: null,
                backgroundAssetMode: 'automatic',
                outputBackgroundColor: null,
              })
            }
            theme={activeTemplateTheme}
            title="Automatic"
          />
          <BackgroundAssetChoice
            active={
              !display.outputBackgroundColor && display.backgroundAssetMode === 'style'
            }
            dataKey="style"
            meta="Template default"
            onClick={() =>
              presenter.setDisplay({
                backgroundAssetId: null,
                backgroundAssetMode: 'style',
                outputBackgroundColor: null,
              })
            }
            theme={activeTemplateTheme}
            title="Use style background"
          />
          {backgroundAssetOptions.map((option) => (
            <BackgroundAssetChoice
              active={
                !display.outputBackgroundColor &&
                display.backgroundAssetMode === 'manual' &&
                option.asset.id === display.backgroundAssetId
              }
              asset={option.asset}
              key={option.asset.id}
              meta={formatBackgroundAssetOptionMeta(option)}
              onClick={() =>
                presenter.setDisplay({
                  backgroundAssetId: option.asset.id,
                  backgroundAssetMode: 'manual',
                  outputBackgroundColor: null,
                })
              }
              title={option.asset.title}
            />
          ))}
        </div>

        <BackgroundAssetCatalogMessage
          backgroundAssetCatalog={backgroundAssetCatalog}
          backgroundAssetOptions={backgroundAssetOptions}
          selectedAssetId={
            display.backgroundAssetMode === 'manual' ? display.backgroundAssetId : null
          }
          selectedBackgroundAsset={selectedBackgroundAsset}
        />
      </section>

      <section className="rounded-panel border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">Box and text colors</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              Override the selected style for this session.
            </p>
          </div>
          <Button
            intent="quiet"
            onClick={() =>
              presenter.setDisplay({
                panelBackgroundColor:
                  defaultPresenterDisplaySettings.panelBackgroundColor,
                panelBackgroundOpacity:
                  defaultPresenterDisplaySettings.panelBackgroundOpacity,
                arabicTextColor: defaultPresenterDisplaySettings.arabicTextColor,
                translationTextColor:
                  defaultPresenterDisplaySettings.translationTextColor,
                metadataTextColor: defaultPresenterDisplaySettings.metadataTextColor,
              })
            }
            size="sm"
          >
            Reset
          </Button>
        </div>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <ColorControl
              label="Box"
              onChange={(value) => presenter.setDisplay({ panelBackgroundColor: value })}
              value={display.panelBackgroundColor ?? '#000000'}
            />
            <ColorControl
              label="Arabic"
              onChange={(value) => presenter.setDisplay({ arabicTextColor: value })}
              value={display.arabicTextColor ?? '#ffffff'}
            />
            <ColorControl
              label="Translation"
              onChange={(value) => presenter.setDisplay({ translationTextColor: value })}
              value={display.translationTextColor ?? '#f6e7bc'}
            />
          </div>
          <ColorControl
            label="Metadata"
            onChange={(value) => presenter.setDisplay({ metadataTextColor: value })}
            value={display.metadataTextColor ?? '#b8b8b8'}
          />
          <label className="grid gap-1.5">
            <span className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.1em] text-muted">
              <span>Box opacity</span>
              <span>{display.panelBackgroundOpacity}%</span>
            </span>
            <input
              aria-label="Box opacity"
              className="w-full accent-saffron"
              max={100}
              min={0}
              onChange={(event) =>
                presenter.setDisplay({
                  panelBackgroundOpacity: clamp(Number(event.target.value), 0, 100),
                })
              }
              type="range"
              value={display.panelBackgroundOpacity}
            />
          </label>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold">Layout</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {displayLayoutKinds.map((kind) => (
            <DisplayOptionButton
              active={kind === display.outputLook}
              ariaLabel={`Use ${layoutCopy[kind].title} layout`}
              key={kind}
              meta={
                defaultOutputLooks[kind].allowTransparentBackground ? 'Keyable' : 'Fill'
              }
              onClick={() => presenter.setOutputLook(kind)}
              title={layoutCopy[kind].title}
            />
          ))}
        </div>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-1.5">
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">
              Apply placement to
            </span>
            <div className="grid gap-2 sm:grid-cols-3">
              {textPlacementScopeOptions.map((option) => (
                <DisplayOptionButton
                  active={option.value === display.textPlacementScope}
                  ariaLabel={option.ariaLabel}
                  key={option.value}
                  meta={option.meta}
                  onClick={() =>
                    presenter.setDisplay({ textPlacementScope: option.value })
                  }
                  title={option.title}
                />
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">
              Keep clear
            </span>
            <div className="grid gap-2 sm:grid-cols-3">
              {textPlacementZoneOptions.map((option) => (
                <DisplayOptionButton
                  active={option.value === display.textPlacementZone}
                  ariaLabel={option.ariaLabel}
                  key={option.value}
                  meta={option.meta}
                  onClick={() =>
                    presenter.setDisplay({ textPlacementZone: option.value })
                  }
                  title={option.title}
                />
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">
              Arabic/English gap
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {languageLayerGapOptions.map((option) => (
                <DisplayOptionButton
                  active={option.value === display.languageLayerGap}
                  ariaLabel={option.ariaLabel}
                  key={option.value}
                  meta={option.meta}
                  onClick={() => presenter.setDisplay({ languageLayerGap: option.value })}
                  title={option.title}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <DisplayLanguageControls display={display} onChange={presenter.setDisplay} />

      <PresentationTextControls
        content={presenter.activeContent}
        display={display}
        onChange={presenter.updateActiveContent}
      />

      <TextFitControls
        display={display}
        hasVisibleReadableText={textFitGroups.hasVisibleReadableText}
        hasVisibleSourceText={textFitGroups.hasVisibleSourceText}
        onChange={presenter.setDisplay}
      />
    </div>
  )
}

// ============================================================================
// PROTOTYPE (wayfinder #178): inline on-canvas text/background editing.
// Throwaway UI exploration, gated behind ?inlineEditVariant=a|b|c and dev-only.
// Answers "what should click-to-edit-on-canvas text/background editing look
// like?" — not for production. Capture the decision, then delete this block.
// ============================================================================

type InlineEditPrototypeVariant = 'off' | 'a' | 'b' | 'c'

const inlineEditPrototypeVariantOrder: readonly InlineEditPrototypeVariant[] = [
  'off',
  'a',
  'b',
  'c',
]

const inlineEditPrototypeVariantLabels: Record<InlineEditPrototypeVariant, string> = {
  off: 'Off — current panel',
  a: 'A — Ambient canvas',
  b: 'B — Toolbar + drawer',
  c: 'C — Edit-design mode',
}

function readInlineEditPrototypeVariant(): InlineEditPrototypeVariant {
  if (typeof window === 'undefined') {
    return 'off'
  }

  const raw = new URLSearchParams(window.location.search).get('inlineEditVariant')

  return raw === 'a' || raw === 'b' || raw === 'c' ? raw : 'off'
}

function useInlineEditPrototypeVariant(): [
  InlineEditPrototypeVariant,
  (next: InlineEditPrototypeVariant) => void,
] {
  const [variant, setVariantState] = useState<InlineEditPrototypeVariant>(
    readInlineEditPrototypeVariant,
  )

  const setVariant = useCallback((next: InlineEditPrototypeVariant) => {
    const url = new URL(window.location.href)

    if (next === 'off') {
      url.searchParams.delete('inlineEditVariant')
    } else {
      url.searchParams.set('inlineEditVariant', next)
    }

    window.history.replaceState(null, '', url)
    setVariantState(next)
  }, [])

  return [variant, setVariant]
}

function InlineEditPrototypeSwitcher({
  onChange,
  variant,
}: {
  onChange: (variant: InlineEditPrototypeVariant) => void
  variant: InlineEditPrototypeVariant
}) {
  const index = inlineEditPrototypeVariantOrder.indexOf(variant)

  function cycle(delta: number): void {
    const length = inlineEditPrototypeVariantOrder.length
    const nextIndex = (index + delta + length) % length
    const next = inlineEditPrototypeVariantOrder[nextIndex]

    if (next) {
      onChange(next)
    }
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-ink px-3 py-2 text-surface shadow-2xl">
      <button
        aria-label="Previous prototype variant"
        className="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-white/10"
        onClick={() => cycle(-1)}
        type="button"
      >
        ←
      </button>
      <span className="text-xs font-bold uppercase tracking-[0.08em]">
        #178 prototype: {inlineEditPrototypeVariantLabels[variant]}
      </span>
      <button
        aria-label="Next prototype variant"
        className="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-white/10"
        onClick={() => cycle(1)}
        type="button"
      >
        →
      </button>
    </div>
  )
}

interface InlineEditSelectionState {
  lineId: string
  start: number
  end: number
  rect: DOMRect
}

function useInlineEditSelectionToolbar(input: {
  canvasRef: RefObject<HTMLDivElement | null>
  content: ContentItem | null
  enabled: boolean
  onContentChange: (content: ContentItem) => void
}): {
  selection: InlineEditSelectionState | null
  applyMark: (mark: PresentationTextMark, highlightColor?: string) => void
  clearLine: (lineId: string) => void
} {
  const [rawSelection, setSelection] = useState<InlineEditSelectionState | null>(null)
  const selection = input.enabled ? rawSelection : null

  useEffect(() => {
    if (!input.enabled) {
      return undefined
    }

    function handleSelectionChange(): void {
      const canvas = input.canvasRef.current
      const domSelection = window.getSelection()

      if (
        !canvas ||
        !domSelection ||
        domSelection.isCollapsed ||
        domSelection.rangeCount === 0
      ) {
        setSelection(null)
        return
      }

      const range = domSelection.getRangeAt(0)

      if (!canvas.contains(range.commonAncestorContainer)) {
        setSelection(null)
        return
      }

      const lineElement = getEnclosingLineElement(range.commonAncestorContainer, canvas)

      if (!lineElement?.dataset.outputLineId) {
        setSelection(null)
        return
      }

      const start = getPlainTextOffsetWithinElement(
        lineElement,
        range.startContainer,
        range.startOffset,
      )
      const end = getPlainTextOffsetWithinElement(
        lineElement,
        range.endContainer,
        range.endOffset,
      )

      if (start === end) {
        setSelection(null)
        return
      }

      setSelection({
        lineId: lineElement.dataset.outputLineId,
        start: Math.min(start, end),
        end: Math.max(start, end),
        rect: range.getBoundingClientRect(),
      })
    }

    document.addEventListener('selectionchange', handleSelectionChange)
    return () => document.removeEventListener('selectionchange', handleSelectionChange)
  }, [input.enabled, input.canvasRef])

  function applyMark(mark: PresentationTextMark, highlightColor?: string): void {
    if (!selection || !input.content) {
      return
    }

    const nextContent = togglePresentationTextLayerMark({
      codeUnitSelectionEnd: selection.end,
      codeUnitSelectionStart: selection.start,
      content: input.content,
      ...(highlightColor ? { highlightColor } : {}),
      mark,
      segmentId: selection.lineId,
    })

    input.onContentChange(nextContent)
    setSelection(null)
    window.getSelection()?.removeAllRanges()
  }

  function clearLine(lineId: string): void {
    if (!input.content) {
      return
    }

    input.onContentChange(
      clearPresentationTextLayerMarks({ content: input.content, segmentId: lineId }),
    )
    setSelection(null)
    window.getSelection()?.removeAllRanges()
  }

  return { selection, applyMark, clearLine }
}

function getEnclosingLineElement(node: Node, root: HTMLElement): HTMLElement | null {
  let current: Node | null = node.nodeType === Node.TEXT_NODE ? node.parentElement : node

  while (current && current !== root) {
    if (current instanceof HTMLElement && current.dataset.outputLineId) {
      return current
    }

    current = current.parentElement
  }

  return null
}

function getPlainTextOffsetWithinElement(root: Node, node: Node, offset: number): number {
  const range = document.createRange()
  range.selectNodeContents(root)
  range.setEnd(node, offset)
  return range.toString().length
}

const inlineEditHighlightSwatches = [
  defaultPresentationHighlightColor,
  '#fff2a8',
  '#bde0fe',
  '#c7f9cc',
] as const

function InlineTextFormatToolbar({
  onApplyMark,
  onClear,
  rect,
}: {
  onApplyMark: (mark: PresentationTextMark, highlightColor?: string) => void
  onClear: () => void
  rect: DOMRect
}) {
  const markControls: ReadonlyArray<{
    icon: typeof Bold
    label: string
    mark: PresentationTextMark
  }> = [
    { icon: Bold, label: 'Bold', mark: 'bold' },
    { icon: Italic, label: 'Italic', mark: 'italic' },
    { icon: Underline, label: 'Underline', mark: 'underline' },
  ]

  return (
    <div
      className="fixed z-40 flex items-center gap-1 rounded-compact border border-line bg-surface px-1.5 py-1 shadow-2xl"
      style={{
        left: rect.left + rect.width / 2,
        top: rect.top - 10,
        transform: 'translate(-50%, -100%)',
      }}
    >
      {markControls.map((control) => (
        <button
          aria-label={control.label}
          className="grid size-7 cursor-pointer place-items-center rounded-compact text-ink hover:bg-soft"
          key={control.mark}
          onClick={() => onApplyMark(control.mark)}
          onMouseDown={(event) => event.preventDefault()}
          title={control.label}
          type="button"
        >
          <control.icon aria-hidden="true" size={14} />
        </button>
      ))}
      <div className="mx-0.5 flex items-center gap-1 border-l border-line pl-1">
        <Highlighter aria-hidden="true" className="text-muted" size={13} />
        {inlineEditHighlightSwatches.map((swatch) => (
          <button
            aria-label={`Highlight ${swatch}`}
            className="size-5 cursor-pointer rounded-full border border-line"
            key={swatch}
            onClick={() => onApplyMark('highlight', swatch)}
            onMouseDown={(event) => event.preventDefault()}
            style={{ backgroundColor: swatch }}
            title={`Highlight ${swatch}`}
            type="button"
          />
        ))}
      </div>
      <button
        aria-label="Clear formatting"
        className="ml-0.5 grid size-7 cursor-pointer place-items-center rounded-compact text-muted hover:bg-soft hover:text-ink"
        onClick={onClear}
        onMouseDown={(event) => event.preventDefault()}
        title="Clear formatting"
        type="button"
      >
        <RotateCcw aria-hidden="true" size={14} />
      </button>
    </div>
  )
}

function InlineEditBackgroundChoices({
  automaticBackgroundAsset,
  backgroundAssetOptions,
  display,
  layout = 'grid',
  onDisplayChange,
}: {
  automaticBackgroundAsset: BackgroundAsset | null
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  display: PresenterDisplaySettings
  layout?: 'grid' | 'row'
  onDisplayChange: (display: Partial<PresenterDisplaySettings>) => void
}) {
  const isAutomatic =
    !display.outputBackgroundColor && display.backgroundAssetMode === 'automatic'

  return (
    <div
      className={
        layout === 'row'
          ? 'flex items-center gap-2 overflow-x-auto pb-1'
          : 'grid grid-cols-4 gap-2'
      }
    >
      <button
        className={[
          'shrink-0 rounded-compact border px-2 py-1.5 text-[11px] font-bold uppercase',
          isAutomatic
            ? 'border-saffron bg-saffron/15 text-ink'
            : 'border-line bg-surface text-muted',
        ].join(' ')}
        onClick={() =>
          onDisplayChange({
            backgroundAssetId: null,
            backgroundAssetMode: 'automatic',
            outputBackgroundColor: null,
          })
        }
        title={
          automaticBackgroundAsset ? `Now: ${automaticBackgroundAsset.title}` : 'Automatic'
        }
        type="button"
      >
        Auto
      </button>
      {presenterBackgroundColorPresets.map((preset) => (
        <button
          aria-label={preset.title}
          className={[
            'size-8 shrink-0 rounded-full border-2',
            display.outputBackgroundColor === preset.color
              ? 'border-saffron'
              : 'border-line',
          ].join(' ')}
          key={preset.id}
          onClick={() => onDisplayChange({ outputBackgroundColor: preset.color })}
          style={
            preset.color
              ? { backgroundColor: preset.color }
              : { backgroundColor: '#1c2226' }
          }
          title={preset.title}
          type="button"
        />
      ))}
      {backgroundAssetOptions.slice(0, 6).map((option) => (
        <button
          aria-label={option.asset.title}
          className={[
            'h-9 w-14 shrink-0 rounded-compact border-2 bg-cover bg-center',
            display.backgroundAssetMode === 'manual' &&
            display.backgroundAssetId === option.asset.id
              ? 'border-saffron'
              : 'border-line',
          ].join(' ')}
          key={option.asset.id}
          onClick={() =>
            onDisplayChange({
              backgroundAssetId: option.asset.id,
              backgroundAssetMode: 'manual',
              outputBackgroundColor: null,
            })
          }
          style={{ backgroundImage: `url(${option.asset.src})` }}
          title={option.asset.title}
          type="button"
        />
      ))}
    </div>
  )
}

function InlineEditAdvancedLayout({
  display,
  onSetOutputLook,
}: {
  display: PresenterDisplaySettings
  onSetOutputLook: (look: OutputLookKind) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-panel border border-dashed border-line p-3">
      <button
        className="flex w-full cursor-pointer items-center justify-between text-xs font-bold uppercase tracking-[0.1em] text-muted"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        Advanced layout
        <ChevronDown
          aria-hidden="true"
          className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
          size={14}
        />
      </button>
      {open ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {displayLayoutKinds.map((kind) => (
            <button
              aria-pressed={kind === display.outputLook}
              className={[
                'rounded-compact border px-2 py-1.5 text-left text-xs font-bold',
                kind === display.outputLook
                  ? 'border-saffron bg-saffron/10 text-ink'
                  : 'border-line bg-surface text-muted',
              ].join(' ')}
              key={kind}
              onClick={() => onSetOutputLook(kind)}
              type="button"
            >
              {layoutCopy[kind].title}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function InlineEditPrototypeToolsPanel({
  activeLineId,
  automaticBackgroundAsset,
  backgroundAssetOptions,
  backgroundPickerOpen,
  display,
  onClear,
  onDisplayChange,
  onSetOutputLook,
  onToggleBackgroundPicker,
  variant,
}: {
  activeLineId: string | null
  automaticBackgroundAsset: BackgroundAsset | null
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  backgroundPickerOpen: boolean
  display: PresenterDisplaySettings
  onClear: () => void
  onDisplayChange: (display: Partial<PresenterDisplaySettings>) => void
  onSetOutputLook: (look: OutputLookKind) => void
  onToggleBackgroundPicker: () => void
  variant: InlineEditPrototypeVariant
}) {
  return (
    <div className="space-y-3">
      {variant === 'a' ? (
        <section className="rounded-panel border border-line bg-surface p-3">
          <h2 className="text-sm font-bold">Design controls moved to the preview</h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            Click any text on the live preview to format it. Click the background to change
            it.
          </p>
          <Button
            className="mt-3"
            disabled={!activeLineId}
            intent="quiet"
            onClick={onClear}
            size="sm"
          >
            <RotateCcw aria-hidden="true" size={14} />
            Clear formatting
          </Button>
        </section>
      ) : null}

      {variant === 'b' ? (
        <section className="rounded-panel border border-line bg-surface p-3">
          <h2 className="text-sm font-bold">Text: click on the preview</h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            Select words on the live preview for a formatting toolbar.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button intent="secondary" onClick={onToggleBackgroundPicker} size="sm">
              <ImageIcon aria-hidden="true" size={14} />
              Background &amp; style
            </Button>
            <Button disabled={!activeLineId} intent="quiet" onClick={onClear} size="sm">
              <RotateCcw aria-hidden="true" size={14} />
              Clear formatting
            </Button>
          </div>
          {backgroundPickerOpen ? (
            <div className="fixed inset-y-0 right-0 z-50 w-72 overflow-y-auto border-l border-line bg-surface p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Background &amp; style</h3>
                <Button intent="quiet" onClick={onToggleBackgroundPicker} size="sm">
                  <X aria-hidden="true" size={14} />
                </Button>
              </div>
              <InlineEditBackgroundChoices
                automaticBackgroundAsset={automaticBackgroundAsset}
                backgroundAssetOptions={backgroundAssetOptions}
                display={display}
                onDisplayChange={onDisplayChange}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {variant === 'c' ? (
        <section className="rounded-panel border border-line bg-surface p-3">
          <h2 className="text-sm font-bold">Edit design mode</h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            Use the &quot;Edit design&quot; toggle above the preview to format text and
            change the background. The preview stays read-only otherwise.
          </p>
        </section>
      ) : null}

      <InlineEditAdvancedLayout display={display} onSetOutputLook={onSetOutputLook} />
    </div>
  )
}

function InlineEditFrame({
  backgroundAsset,
  canvasRef,
  display,
  editingEnabled,
  frame,
  onCanvasClick,
  template,
}: {
  backgroundAsset: BackgroundAsset | null | undefined
  canvasRef: RefObject<HTMLDivElement | null>
  display: PresenterDisplaySettings
  editingEnabled: boolean
  frame: PresentationFrame
  onCanvasClick: (event: MouseEvent<HTMLDivElement>) => void
  template: ResolvedDisplayTemplate | undefined
}) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const viewport = canvasRef.current

    if (!viewport || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    function updateScale(): void {
      const width = viewport?.getBoundingClientRect().width ?? 0

      if (width > 0) {
        setScale(width / 1920)
      }
    }

    updateScale()

    const observer = new ResizeObserver(updateScale)
    observer.observe(viewport)

    return () => observer.disconnect()
  }, [canvasRef])

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-panel bg-ink"
      onClick={onCanvasClick}
      ref={canvasRef}
    >
      <div
        className={['absolute origin-top-left', editingEnabled ? 'cursor-text' : ''].join(
          ' ',
        )}
        style={{ height: '1080px', width: '1920px', transform: `scale(${scale})` }}
      >
        <OutputFrame
          backgroundAsset={backgroundAsset}
          busyBackground
          className="h-[1080px] min-h-0 w-[1920px] max-w-none"
          display={display}
          frame={frame}
          template={template}
        />
      </div>
    </div>
  )
}

function InlineEditPrototypeCanvas({
  activeLineId,
  automaticBackgroundAsset,
  backgroundAsset,
  backgroundAssetOptions,
  backgroundPickerOpen,
  canvasRef,
  display,
  editingEnabled,
  frame,
  modeOn,
  onApplyMark,
  onBackgroundClick,
  onClear,
  onDisplayChange,
  onLineClick,
  onToggleMode,
  selection,
  template,
  variant,
}: {
  activeLineId: string | null
  automaticBackgroundAsset: BackgroundAsset | null
  backgroundAsset: BackgroundAsset | null | undefined
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  backgroundPickerOpen: boolean
  canvasRef: RefObject<HTMLDivElement | null>
  display: PresenterDisplaySettings
  editingEnabled: boolean
  frame: PresentationFrame
  modeOn: boolean
  onApplyMark: (mark: PresentationTextMark, highlightColor?: string) => void
  onBackgroundClick: () => void
  onClear: () => void
  onDisplayChange: (display: Partial<PresenterDisplaySettings>) => void
  onLineClick: (lineId: string | null) => void
  onToggleMode: () => void
  selection: InlineEditSelectionState | null
  template: ResolvedDisplayTemplate | undefined
  variant: InlineEditPrototypeVariant
}) {
  function handleCanvasClick(event: MouseEvent<HTMLDivElement>): void {
    const target = event.target instanceof HTMLElement ? event.target : null
    const lineElement = target?.closest<HTMLElement>('[data-output-line-id]')

    if (lineElement?.dataset.outputLineId) {
      onLineClick(lineElement.dataset.outputLineId)
      return
    }

    onLineClick(null)
    onBackgroundClick()
  }

  return (
    <div className="space-y-2">
      {variant === 'c' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-panel border border-line bg-soft px-3 py-2">
          <Button intent={modeOn ? 'primary' : 'secondary'} onClick={onToggleMode} size="sm">
            <Type aria-hidden="true" size={14} />
            {modeOn ? 'Done editing' : 'Edit design'}
          </Button>
          {modeOn ? (
            <div className="flex items-center gap-1">
              <button
                aria-label="Bold"
                className="grid size-8 cursor-pointer place-items-center rounded-compact border border-line bg-surface disabled:opacity-40"
                disabled={!selection}
                onClick={() => onApplyMark('bold')}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
              >
                <Bold aria-hidden="true" size={14} />
              </button>
              <button
                aria-label="Italic"
                className="grid size-8 cursor-pointer place-items-center rounded-compact border border-line bg-surface disabled:opacity-40"
                disabled={!selection}
                onClick={() => onApplyMark('italic')}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
              >
                <Italic aria-hidden="true" size={14} />
              </button>
              <button
                aria-label="Underline"
                className="grid size-8 cursor-pointer place-items-center rounded-compact border border-line bg-surface disabled:opacity-40"
                disabled={!selection}
                onClick={() => onApplyMark('underline')}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
              >
                <Underline aria-hidden="true" size={14} />
              </button>
              <button
                aria-label="Highlight"
                className="grid size-8 cursor-pointer place-items-center rounded-compact border border-line bg-surface disabled:opacity-40"
                disabled={!selection}
                onClick={() => onApplyMark('highlight')}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
              >
                <Highlighter aria-hidden="true" size={14} />
              </button>
              <Button disabled={!activeLineId} intent="quiet" onClick={onClear} size="sm">
                <RotateCcw aria-hidden="true" size={14} />
                Clear
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="relative">
        <InlineEditFrame
          backgroundAsset={backgroundAsset}
          canvasRef={canvasRef}
          display={display}
          editingEnabled={editingEnabled}
          frame={frame}
          onCanvasClick={handleCanvasClick}
          template={template}
        />
        {editingEnabled && selection && (variant === 'a' || variant === 'b') ? (
          <InlineTextFormatToolbar
            onApplyMark={onApplyMark}
            onClear={onClear}
            rect={selection.rect}
          />
        ) : null}
        {editingEnabled && variant === 'a' && backgroundPickerOpen ? (
          <div className="absolute right-2 top-2 z-30 w-64 rounded-panel border border-line bg-surface p-3 shadow-2xl">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.08em] text-muted">
              Background
            </p>
            <InlineEditBackgroundChoices
              automaticBackgroundAsset={automaticBackgroundAsset}
              backgroundAssetOptions={backgroundAssetOptions}
              display={display}
              onDisplayChange={onDisplayChange}
            />
          </div>
        ) : null}
      </div>

      {variant === 'c' && modeOn ? (
        <div className="rounded-panel border border-line bg-surface p-2">
          <InlineEditBackgroundChoices
            automaticBackgroundAsset={automaticBackgroundAsset}
            backgroundAssetOptions={backgroundAssetOptions}
            display={display}
            layout="row"
            onDisplayChange={onDisplayChange}
          />
        </div>
      ) : null}
    </div>
  )
}

// ============================================================================
// End prototype block (wayfinder #178).
// ============================================================================

function getTextFitGroupVisibility(
  frame: PresentationFrame | null,
  display: ReturnType<typeof usePresenterSession>['state']['display'],
): { hasVisibleReadableText: boolean; hasVisibleSourceText: boolean } {
  const blocks = frame?.blocks ?? []
  const hasSourceText = blocks.some((block) => block.type === 'arabicLine')
  const hasAlwaysReadableText = blocks.some(
    (block) =>
      block.type === 'announcementText' ||
      block.type === 'countdownTimer' ||
      block.type === 'primaryLine',
  )
  const hasTranslationText = blocks.some((block) => block.type === 'translationLine')

  return {
    hasVisibleReadableText:
      hasAlwaysReadableText || (display.showTranslation && hasTranslationText),
    hasVisibleSourceText: display.showArabic && hasSourceText,
  }
}

function DisplayOptionButton({
  active,
  ariaLabel,
  meta,
  onClick,
  title,
}: {
  active: boolean
  ariaLabel: string
  meta: string
  onClick: () => void
  title: string
}) {
  return (
    <button
      aria-label={ariaLabel}
      aria-pressed={active}
      className={[
        'flex h-10 cursor-pointer items-center justify-between gap-3 rounded-compact border px-3 text-left text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-saffron bg-saffron/10 text-ink'
          : 'border-line bg-surface hover:border-saffron hover:bg-soft',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      <span className="min-w-0 truncate">{title}</span>
      <span
        className={
          active ? 'shrink-0 text-xs text-saffron' : 'shrink-0 text-xs text-muted'
        }
      >
        {meta}
      </span>
    </button>
  )
}

function ColorControl({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  const inputId = useId()
  const popoverRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [draftValue, setDraftValue] = useState(value)
  const normalizedValue = normalizeHexColor(value) ?? '#000000'
  const validDraftValue = normalizeHexColor(draftValue)

  useEffect(() => {
    if (!open) {
      return
    }

    function handlePointerDown(event: PointerEvent): void {
      if (event.target instanceof Node && !popoverRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  function handleHexChange(nextValue: string): void {
    setDraftValue(nextValue)

    const normalizedColor = normalizeHexColor(nextValue)
    if (normalizedColor) {
      onChange(normalizedColor)
    }
  }

  return (
    <div className="relative grid gap-1.5" ref={popoverRef}>
      <label
        className="text-xs font-bold uppercase tracking-[0.1em] text-muted"
        htmlFor={inputId}
      >
        {label}
      </label>
      <button
        aria-expanded={open}
        aria-label={`${label} color ${normalizedValue}`}
        className="flex h-9 cursor-pointer items-center gap-2 rounded-compact border border-line bg-soft px-2 text-left transition-colors hover:border-saffron hover:bg-saffron/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
        onClick={() => {
          setDraftValue(normalizedValue)
          setOpen((value) => !value)
        }}
        type="button"
      >
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded border border-line shadow-inner"
          style={{ backgroundColor: normalizedValue }}
        />
        <span className="font-mono text-xs font-bold uppercase text-ink">
          {normalizedValue}
        </span>
      </button>
      {open ? (
        <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[min(280px,calc(100vw-48px))] rounded-panel border border-line bg-surface p-3 shadow-2xl">
          <div className="grid grid-cols-6 gap-1.5">
            {colorSwatches.map((swatch) => {
              const active = swatch === normalizedValue

              return (
                <button
                  aria-label={`Use ${swatch}`}
                  aria-pressed={active}
                  className={[
                    'size-8 cursor-pointer rounded-compact border transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
                    active ? 'border-ink ring-2 ring-saffron' : 'border-line',
                  ].join(' ')}
                  key={swatch}
                  onClick={() => {
                    setDraftValue(swatch)
                    onChange(swatch)
                  }}
                  style={{ backgroundColor: swatch }}
                  type="button"
                />
              )
            })}
          </div>
          <div className="mt-3 grid gap-1.5">
            <label
              className="text-xs font-bold uppercase tracking-[0.1em] text-muted"
              htmlFor={inputId}
            >
              Exact hex
            </label>
            <input
              className={[
                'h-9 rounded-compact border bg-surface px-2 font-mono text-sm font-bold uppercase text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-saffron/20',
                validDraftValue ? 'border-line focus:border-saffron' : 'border-red',
              ].join(' ')}
              id={inputId}
              inputMode="text"
              onChange={(event) => handleHexChange(event.target.value)}
              placeholder="#223344"
              value={draftValue}
            />
            {!validDraftValue ? (
              <span className="text-xs font-semibold text-red">
                Use a 6 digit hex color, like #223344.
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function normalizeHexColor(value: string): string | null {
  const normalized = value.trim().toLowerCase()

  if (/^#[\da-f]{6}$/.test(normalized)) {
    return normalized
  }

  return null
}

function BackgroundColorChoice({
  active,
  onClick,
  preset,
  theme,
}: {
  active: boolean
  onClick: () => void
  preset: (typeof presenterBackgroundColorPresets)[number]
  theme: ThemePreset | null
}) {
  return (
    <button
      aria-label={`Use ${preset.title} output background`}
      aria-pressed={active}
      className={[
        'grid min-h-[72px] cursor-pointer grid-cols-[76px_minmax(0,1fr)] items-center gap-3 rounded-compact border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-saffron bg-saffron/10 text-ink'
          : 'border-line bg-surface hover:border-saffron hover:bg-soft',
      ].join(' ')}
      data-output-background-color-preset={preset.id}
      onClick={onClick}
      type="button"
    >
      {preset.color ? (
        <span
          aria-hidden="true"
          className="block h-10 rounded-compact border border-black/10 shadow-inner"
          style={{ backgroundColor: preset.color }}
        />
      ) : (
        <TemplateThumbnail theme={theme} />
      )}
      <span className="min-w-0">
        <span className="block text-sm font-bold leading-tight">{preset.title}</span>
        <span className="mt-1 block text-xs font-semibold leading-tight text-muted">
          {preset.meta}
        </span>
      </span>
    </button>
  )
}

function BackgroundAssetChoice({
  active,
  asset,
  dataKey,
  meta,
  onClick,
  theme,
  title,
}: {
  active: boolean
  asset?: BackgroundAsset | undefined
  dataKey?: string | undefined
  meta: string
  onClick: () => void
  theme?: ThemePreset | null | undefined
  title: string
}) {
  return (
    <button
      aria-label={`Use background ${title}`}
      aria-pressed={active}
      className={[
        'grid min-h-[72px] cursor-pointer grid-cols-[76px_minmax(0,1fr)] items-center gap-3 rounded-compact border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-saffron bg-saffron/10 text-ink'
          : 'border-line bg-surface hover:border-saffron hover:bg-soft',
      ].join(' ')}
      data-background-asset-choice={asset?.id ?? dataKey ?? 'template-default'}
      onClick={onClick}
      type="button"
    >
      {asset ? (
        <BackgroundAssetThumbnail asset={asset} />
      ) : (
        <TemplateThumbnail theme={theme ?? null} />
      )}
      <span className="min-w-0">
        <span className="block text-sm font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-xs font-semibold leading-tight text-muted">
          {meta}
        </span>
      </span>
    </button>
  )
}

function BackgroundAssetThumbnail({ asset }: { asset: BackgroundAsset }) {
  const style: CSSProperties = {
    backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.08), rgba(0,0,0,0.46)), url("${asset.src}")`,
    backgroundPosition: 'center',
    backgroundSize: 'cover',
  }

  return (
    <span
      aria-hidden="true"
      className="relative block h-10 overflow-hidden rounded-compact border border-black/10 bg-ink"
      style={style}
    >
      <span className="absolute inset-x-2 bottom-2 grid gap-1 rounded-[4px] bg-black/65 p-1">
        <span className="h-1.5 w-2/3 rounded-full bg-white" />
        <span className="h-1.5 w-1/2 rounded-full bg-white/70" />
      </span>
    </span>
  )
}

function BackgroundAssetCatalogMessage({
  backgroundAssetCatalog,
  backgroundAssetOptions,
  selectedAssetId,
  selectedBackgroundAsset,
}: {
  backgroundAssetCatalog: BackgroundAssetCatalogState
  backgroundAssetOptions: readonly PresenterBackgroundAssetOption[]
  selectedAssetId: string | null
  selectedBackgroundAsset: BackgroundAsset | null
}) {
  if (
    selectedAssetId &&
    !selectedBackgroundAsset &&
    backgroundAssetCatalog.status === 'ready'
  ) {
    return (
      <p className="mt-3 rounded-compact border border-saffron/40 bg-saffron/10 p-2 text-xs font-semibold text-muted">
        Selected background is unavailable, no longer approved, or not available for this
        layout.
      </p>
    )
  }

  if (backgroundAssetCatalog.status === 'ready' && backgroundAssetOptions.length > 0) {
    return null
  }

  const tone =
    backgroundAssetCatalog.status === 'error'
      ? 'border-red/30 bg-red/10 text-red'
      : 'border-line bg-soft text-muted'

  return (
    <p className={`mt-3 rounded-compact border p-2 text-xs font-semibold ${tone}`}>
      {backgroundAssetCatalog.status === 'ready' && backgroundAssetOptions.length === 0
        ? 'No approved backgrounds for this layout yet.'
        : backgroundAssetCatalog.message}
    </p>
  )
}

function formatBackgroundAssetOptionMeta({
  asset,
  recommendation,
}: PresenterBackgroundAssetOption): string {
  if (recommendation) {
    return `Recommended: ${formatBackgroundRecommendationSource(recommendation.source)}`
  }

  return asset.tags[0]?.label ?? asset.source.label
}

function formatBackgroundRecommendationSource(source: string): string {
  switch (source) {
    case 'work':
      return 'work'
    case 'content_kind':
      return 'content'
    case 'source_kind':
      return 'source'
    case 'tag':
      return 'tag'
    case 'output_look':
      return 'layout'
    case 'global':
      return 'global'
    default:
      return source
  }
}

function TemplateChoice({
  active,
  description,
  meta,
  onClick,
  theme,
  title,
}: {
  active: boolean
  description: string
  meta: string
  onClick: () => void
  theme: ThemePreset | null
  title: string
}) {
  return (
    <button
      aria-pressed={active}
      className={[
        'grid cursor-pointer grid-cols-[76px_minmax(0,1fr)] items-center gap-3 rounded-panel border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-saffron bg-saffron/10 text-ink'
          : 'border-line bg-surface hover:border-saffron hover:bg-soft',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      <TemplateThumbnail theme={theme} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{title}</span>
        <span className="mt-0.5 block line-clamp-2 text-xs text-muted">
          {description}
        </span>
        <span
          className={[
            'mt-1 block truncate text-xs font-semibold',
            active ? 'text-saffron' : 'text-red',
          ].join(' ')}
        >
          {meta}
        </span>
      </span>
    </button>
  )
}

function TemplateThumbnail({ theme }: { theme: ThemePreset | null }) {
  const style = createTemplateThumbnailStyle(theme)
  const panelStyle: CSSProperties = theme?.palette.surface
    ? { backgroundColor: theme.palette.surface }
    : {}
  const primaryStyle: CSSProperties = theme
    ? { backgroundColor: theme.palette.primaryText }
    : {}
  const translationStyle: CSSProperties = theme
    ? { backgroundColor: theme.palette.translationText }
    : {}
  const accentStyle: CSSProperties = theme
    ? { backgroundColor: theme.palette.accent }
    : {}

  return (
    <span
      aria-hidden="true"
      className="relative block h-10 overflow-hidden rounded-compact border border-black/10 bg-ink"
      style={style}
    >
      <span
        className="absolute inset-x-2 bottom-2 grid gap-1 rounded-[4px] bg-black/65 p-1"
        style={panelStyle}
      >
        <span className="h-1.5 w-2/3 rounded-full bg-white" style={primaryStyle} />
        <span className="h-1.5 w-1/2 rounded-full bg-white/70" style={translationStyle} />
      </span>
      <span
        className="absolute right-2 top-2 size-2 rounded-full bg-saffron"
        style={accentStyle}
      />
    </span>
  )
}

function createTemplateThumbnailStyle(theme: ThemePreset | null): CSSProperties {
  if (!theme) {
    return {}
  }

  const asset = theme.background.assetId
    ? builtInBackgroundAssetById.get(theme.background.assetId)
    : null
  const backgroundImage =
    theme.background.style === 'image' && asset
      ? `${theme.background.cssValue}, url("${asset.src}")`
      : theme.background.style === 'gradient'
        ? theme.background.cssValue
        : undefined

  return {
    backgroundColor: theme.palette.background,
    ...(backgroundImage
      ? {
          backgroundImage,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        }
      : {}),
  }
}

function getDisplayTemplateFamilyTheme(
  family: DisplayTemplateFamily,
): ThemePreset | null {
  return family.themeId ? (builtInThemeById.get(family.themeId) ?? null) : null
}

function getRecommendedTemplateFamilies({
  activeFamily,
  automaticFamily,
  families,
}: {
  activeFamily: DisplayTemplateFamily | null
  automaticFamily: DisplayTemplateFamily | null
  families: readonly DisplayTemplateFamily[]
}): readonly DisplayTemplateFamily[] {
  const relatedIdsByAutomaticFamily: Record<string, readonly string[]> = {
    'template-family:announcement-alert': [
      'template-family:announcement-alert',
      'template-family:neutral-readable',
    ],
    'template-family:dua-ziyarat-soft': [
      'template-family:dua-ziyarat-soft',
      'template-family:neutral-readable',
    ],
    'template-family:neutral-readable': [
      'template-family:neutral-readable',
      'template-family:quran-calm',
    ],
    'template-family:quran-calm': [
      'template-family:quran-calm',
      'template-family:neutral-readable',
    ],
    'template-family:yasin-night': [
      'template-family:yasin-night',
      'template-family:quran-calm',
    ],
    'template-family:ziyarat-ashura-karbala': [
      'template-family:ziyarat-ashura-karbala',
      'template-family:dua-ziyarat-soft',
    ],
  }
  const candidateIds = [
    activeFamily?.id,
    ...(automaticFamily
      ? (relatedIdsByAutomaticFamily[automaticFamily.id] ?? [automaticFamily.id])
      : ['template-family:neutral-readable']),
  ].filter(Boolean)
  const uniqueIds = [...new Set(candidateIds)].slice(0, 2)

  return uniqueIds.flatMap((id) => {
    const family = families.find((candidate) => candidate.id === id)

    return family ? [family] : []
  })
}

function filterTemplateFamilies(
  families: readonly DisplayTemplateFamily[],
  searchTerm: string,
): readonly DisplayTemplateFamily[] {
  const normalizedSearchTerm = searchTerm.trim().toLowerCase()

  if (!normalizedSearchTerm) {
    return families
  }

  return families.filter((family) => {
    const searchableText = [
      family.title,
      family.description,
      family.purposeLabel,
      ...family.tags.map((tag) => tag.label),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return searchableText.includes(normalizedSearchTerm)
  })
}

function formatTemplateTags(tags: readonly { label: string }[]): string {
  return tags
    .slice(0, 2)
    .map((tag) => tag.label)
    .join(' / ')
}

function SearchFilterMenu({
  activeFilter,
  onSelect,
}: {
  activeFilter: PresenterSearchFilter
  onSelect: (filter: PresenterSearchFilter) => void
}) {
  return (
    <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-panel border border-line bg-surface p-1.5 shadow-2xl">
      {searchFilterOptions.map((option) => {
        const active = option.value === activeFilter

        return (
          <button
            aria-pressed={active}
            className={[
              'flex h-9 w-full cursor-pointer items-center justify-between rounded-compact px-2.5 text-left text-sm font-bold transition-colors',
              active ? 'bg-blue/15 text-ink' : 'text-muted hover:bg-soft hover:text-ink',
            ].join(' ')}
            key={option.value}
            onClick={() => onSelect(option.value)}
            type="button"
          >
            {option.label}
            {active ? <span className="text-xs uppercase text-blue">On</span> : null}
          </button>
        )
      })}
    </div>
  )
}

function SearchResultMeta({ item }: { item: ContentItem }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em]">
      <span className="inline-flex min-h-6 items-center gap-1 rounded-full border border-line bg-soft px-2 text-muted">
        <BookOpen aria-hidden="true" size={13} />
        {getSearchKindLabel(item)}
      </span>
      <span className="inline-flex min-h-6 items-center rounded-full border border-line bg-surface px-2 text-muted">
        {getSearchSourceLabel(item)}
      </span>
    </p>
  )
}

function SearchResultPreviewText({ item, query }: { item: ContentItem; query: string }) {
  const previewText = buildPresenterContentPreviewText(item)
  const showTranslation = hasDistinctTranslation(previewText)

  return (
    <div className="mt-1 grid gap-0.5" title={previewText.hoverText}>
      {previewText.originalText ? (
        <p
          className={[
            'line-clamp-1 text-sm font-semibold text-ink',
            isRtlPreviewText(previewText.originalDirection)
              ? 'font-arabic text-right'
              : '',
          ].join(' ')}
          dir={
            previewText.originalDirection === 'auto'
              ? undefined
              : previewText.originalDirection
          }
          lang={previewText.originalLanguage}
        >
          <HighlightedText query={query} text={previewText.originalText} />
        </p>
      ) : null}
      {showTranslation ? (
        <p
          className="line-clamp-2 text-sm text-muted"
          dir={
            previewText.translationDirection === 'auto'
              ? undefined
              : previewText.translationDirection
          }
          lang={previewText.translationLanguage}
        >
          <HighlightedText query={query} text={previewText.translationText} />
        </p>
      ) : null}
      {!previewText.originalText && !showTranslation ? (
        <p className="line-clamp-2 text-sm text-muted">
          <HighlightedText query={query} text={previewText.summaryText} />
        </p>
      ) : null}
    </div>
  )
}

function getShortContentTitle(item: ContentItem): string {
  return item.title.length > 28 ? `${item.title.slice(0, 25)}...` : item.title
}

function hasDistinctTranslation(
  previewText: ReturnType<typeof buildPresenterContentPreviewText>,
): boolean {
  return (
    Boolean(previewText.translationText) &&
    previewText.translationText !== previewText.originalText
  )
}

function isRtlPreviewText(direction: TextDirection): boolean {
  return direction === 'rtl'
}

function getSearchFilterOption(filter: PresenterSearchFilter): {
  label: string
  value: PresenterSearchFilter
} {
  return (
    searchFilterOptions.find((option) => option.value === filter) ?? {
      label: 'All sources',
      value: 'all',
    }
  )
}

function HighlightedText({ query, text }: { query: string; text: string }) {
  const parts = splitTextByQuery(text, query)

  return (
    <>
      {parts.map((part, index) =>
        part.highlighted ? (
          <mark
            className="rounded-[3px] bg-saffron/25 px-0.5 font-bold text-ink"
            key={`${part.text}:${index}`}
          >
            {part.text}
          </mark>
        ) : (
          <span key={`${part.text}:${index}`}>{part.text}</span>
        ),
      )}
    </>
  )
}

function getSearchKindLabel(item: ContentItem): string {
  if (item.kind === 'quran_verse') {
    return 'Quran'
  }

  if (item.kind === 'ziyarat') {
    return 'Ziyarat'
  }

  if (item.kind === 'hadith') {
    return 'Hadith'
  }

  return item.kind.replaceAll('_', ' ')
}

function getSearchSourceLabel(item: ContentItem): string {
  if (item.source.sourceKind === 'quran') {
    return item.source.translator ?? 'Quran'
  }

  if (item.source.sourceKind === 'duas_org') {
    return 'Duas.org'
  }

  if (item.source.sourceKind === 'thaqalayn') {
    return 'Thaqalayn'
  }

  if (item.source.sourceKind === 'manual') {
    return 'Local'
  }

  return item.source.label
}

function shouldSearchLocalContent(filter: PresenterSearchFilter): boolean {
  return filter === 'all' || filter === 'created'
}

function splitTextByQuery(
  text: string,
  query: string,
): { text: string; highlighted: boolean }[] {
  const needle = query.trim().toLocaleLowerCase()

  if (!needle) {
    return [{ text, highlighted: false }]
  }

  const haystack = text.toLocaleLowerCase()
  const parts: { text: string; highlighted: boolean }[] = []
  let cursor = 0
  let matchIndex = haystack.indexOf(needle)

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push({
        text: text.slice(cursor, matchIndex),
        highlighted: false,
      })
    }

    const endIndex = matchIndex + needle.length
    parts.push({
      text: text.slice(matchIndex, endIndex),
      highlighted: true,
    })
    cursor = endIndex
    matchIndex = haystack.indexOf(needle, cursor)
  }

  if (cursor < text.length) {
    parts.push({
      text: text.slice(cursor),
      highlighted: false,
    })
  }

  return parts.length ? parts : [{ text, highlighted: false }]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function readPersistedOperatorTheme(
  storage: ReturnType<typeof getBrowserStorage>,
): OperatorTheme {
  if (typeof window !== 'undefined') {
    const requestedTheme = new URLSearchParams(window.location.search).get(
      'operatorTheme',
    )

    if (requestedTheme === 'dark' || requestedTheme === 'light') {
      return requestedTheme
    }
  }

  return storage?.getItem(operatorThemeStorageKey) === 'dark' ? 'dark' : 'light'
}

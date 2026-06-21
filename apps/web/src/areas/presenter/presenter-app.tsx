import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { builtInDisplayTemplateCatalog, outputLookKinds } from '@wilayah/domain'
import type {
  ContentItem,
  OutputLookKind,
  ResolvedDisplayTemplate,
} from '@wilayah/domain'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'
import {
  Button,
  LayoutChoice,
  Panel,
  SectionHeading,
  TextField,
} from '@wilayah/ui/components'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Eye,
  FilePlus2,
  Languages,
  ListMusic,
  MessageSquareText,
  MonitorPlay,
  Moon,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  Type,
} from 'lucide-react'

import { getBrowserStorage } from '../../lib/browser-storage'
import {
  CustomContentPanel,
  useLocalCustomContentLibrary,
  useLocalCustomContentTemplates,
} from '../custom-content'
import type {
  CustomContentDraftInput,
  CustomContentTemplate,
  CustomContentTemplateInput,
} from '../custom-content'
import {
  FeedbackDialog,
  collectFeedbackAppContext,
  createFeedbackService,
  createLocalFeedbackProvider,
} from '../feedback'
import { OutputPreviewFrame } from './components'
import {
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import { getContentSummary } from './services/phase-one-content'
import {
  rankPresenterSearchResults,
  searchLocalPresenterContent,
} from './services/presenter-content-search'
import type { PresenterSearchFilter, PresenterSearchResult } from './services'
import { resolvePresenterDisplayTemplate } from './services'

type OperatorTheme = 'light' | 'dark'
type OperatorPanelTab = 'context' | 'playlist' | 'display' | 'create'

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

export function PresenterApp() {
  const phaseOneContentLibrary = usePhaseOneContentLibrary()
  const customContentLibrary = useLocalCustomContentLibrary()
  const customContentTemplates = useLocalCustomContentTemplates()
  const contentLibrary = useMemo(
    () => ({
      ...phaseOneContentLibrary,
      items: [...phaseOneContentLibrary.items, ...customContentLibrary.items],
      async searchContent(term: string, options?: { filter?: PresenterSearchFilter }) {
        const phaseResults = await phaseOneContentLibrary.searchContent(term, options)
        const localResults = shouldSearchCustomContent(options?.filter ?? 'all')
          ? searchLocalPresenterContent(term, customContentLibrary.items)
          : []

        return rankPresenterSearchResults([...phaseResults, ...localResults])
      },
    }),
    [customContentLibrary.items, phaseOneContentLibrary],
  )
  const presenter = usePresenterSession(contentLibrary)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const storage = useMemo(() => getBrowserStorage(), [])
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<readonly PresenterSearchResult[]>([])
  const [searchFilter, setSearchFilter] = useState<PresenterSearchFilter>('all')
  const [searchFilterMenuOpen, setSearchFilterMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [focusedSearchIndex, setFocusedSearchIndex] = useState(0)
  const [searchSectionOpen, setSearchSectionOpen] = useState(false)
  const [navigationSectionOpen, setNavigationSectionOpen] = useState(false)
  const [activeOperatorPanel, setActiveOperatorPanel] =
    useState<OperatorPanelTab>('context')
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [operatorTheme, setOperatorTheme] = useState<OperatorTheme>(() =>
    readPersistedOperatorTheme(storage),
  )
  const feedbackService = useMemo(
    () => createFeedbackService(createLocalFeedbackProvider(storage)),
    [storage],
  )
  const activeFrame = presenter.activeContent
    ? buildPresentationFrame({
        content: presenter.activeContent,
        look: defaultOutputLooks[presenter.state.display.outputLook],
      })
    : null
  const activeTemplate = presenter.activeContent
    ? resolvePresenterDisplayTemplate({
        content: presenter.activeContent,
        outputLook: presenter.state.display.outputLook,
        templateFamilyId: presenter.state.display.templateFamilyId,
      })
    : null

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
    let active = true

    contentLibrary.searchContent(searchTerm, { filter: searchFilter }).then(
      (results) => {
        if (!active) {
          return
        }

        setSearchResults(results)
        setFocusedSearchIndex((index) => Math.min(index, Math.max(results.length - 1, 0)))
      },
      () => {
        if (active) {
          setSearchResults([])
          setFocusedSearchIndex(0)
        }
      },
    )

    return () => {
      active = false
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
    showOperatorPanel('playlist')
    setSearchFilterMenuOpen(false)
    searchInputRef.current?.blur()
  }

  function toggleOperatorTheme(): void {
    setOperatorTheme((theme) => (theme === 'dark' ? 'light' : 'dark'))
  }

  function setPresentationMode(mode: 'playlist' | 'source-browse'): void {
    if (mode === 'playlist' && presenter.state.queue.length === 0) {
      showOperatorPanel('playlist')
      return
    }

    presenter.setMode(mode)
  }

  function showOperatorPanel(panel: OperatorPanelTab): void {
    setActiveOperatorPanel(panel)
    setNavigationSectionOpen(true)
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
    showOperatorPanel('playlist')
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
      className="min-h-svh overflow-x-hidden bg-paper text-ink xl:h-svh xl:overflow-hidden"
      data-theme={operatorTheme}
    >
      <div className="mx-auto flex min-h-svh max-w-[1500px] flex-col px-4 py-3 md:px-5 xl:h-full xl:min-h-0">
        <header className="grid shrink-0 gap-2 pb-3 md:flex md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              Wilayah Presenter
            </p>
            <h1 className="truncate text-2xl font-bold leading-tight">
              {presenter.activeContent?.title ?? 'Al-Fatihah 1:1'}
            </h1>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2 md:justify-end">
            <ModeToggle mode={presenter.state.mode} onModeChange={setPresentationMode} />
            <Button onClick={() => showOperatorPanel('create')} title="Create content">
              <FilePlus2 aria-hidden="true" size={18} />
              Create
            </Button>
            <Button
              onClick={() => setFeedbackOpen(true)}
              title="Report bug or send feedback"
            >
              <MessageSquareText aria-hidden="true" size={18} />
              Feedback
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
                <Sun aria-hidden="true" size={18} />
              ) : (
                <Moon aria-hidden="true" size={18} />
              )}
            </Button>
            <Button intent="success" onClick={() => presenter.openOutputWindow()}>
              <MonitorPlay aria-hidden="true" size={18} />
              Present
            </Button>
          </div>
        </header>

        <section className="grid flex-1 gap-4 xl:min-h-0 xl:grid-cols-[minmax(360px,0.78fr)_minmax(520px,1.22fr)] xl:overflow-hidden">
          <div className="order-2 grid min-h-0 content-start gap-4 xl:order-1 xl:grid-rows-[auto_minmax(0,1fr)]">
            <CollapsibleOperatorSection
              ariaLabel="Quran search"
              className="relative z-20 overflow-visible"
              eyebrow="Search"
              onToggle={() => setSearchSectionOpen((open) => !open)}
              open={searchSectionOpen}
              title="Find and present"
            >
              <div className="relative mt-4">
                <TextField
                  ref={searchInputRef}
                  label="Reference, title, or text"
                  leading={<Search aria-hidden="true" size={18} />}
                  onChange={(event) => {
                    setSearchTerm(event.target.value)
                    setFocusedSearchIndex(0)
                    setSearchOpen(Boolean(event.target.value.trim()))
                    setSearchSectionOpen(true)
                  }}
                  onFocus={() => setSearchOpen(Boolean(searchTerm.trim()))}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Try 36, Yasin, Ashura, knowledge, or worthy entrance"
                  trailing={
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
              </div>

              {searchOpen && searchResults.length ? (
                <div className="absolute left-4 right-4 top-[calc(100%-12px)] z-30 max-h-[44vh] overflow-y-auto rounded-panel border border-line bg-surface p-2 shadow-2xl">
                  {searchResults.map((result, index) => {
                    const focused = index === focusedSearchIndex

                    return (
                      <div
                        className={[
                          'grid gap-3 rounded-compact border p-3 transition sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center',
                          'hover:border-saffron hover:bg-soft',
                          focused ? 'border-saffron bg-soft' : 'border-transparent',
                        ].join(' ')}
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
                          <h2 className="mt-1 truncate text-base font-bold">
                            <HighlightedText
                              query={normalizedSearchTerm}
                              text={result.item.title}
                            />
                          </h2>
                          <p className="mt-1 line-clamp-2 text-sm text-muted">
                            <HighlightedText
                              query={normalizedSearchTerm}
                              text={getContentSummary(result.item)}
                            />
                          </p>
                        </button>
                        <div className="flex gap-2 sm:justify-end">
                          <Button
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
            </CollapsibleOperatorSection>

            <CollapsibleOperatorSection
              ariaLabel="operator workspace"
              className="flex min-h-0 flex-col overflow-hidden"
              eyebrow="Session"
              onToggle={() => setNavigationSectionOpen((open) => !open)}
              open={navigationSectionOpen}
              title={
                activeOperatorPanel === 'context'
                  ? 'Previous / live / next'
                  : activeOperatorPanel === 'playlist'
                    ? 'Session playlist'
                    : activeOperatorPanel === 'display'
                      ? 'Output settings'
                      : 'Create content'
              }
            >
              <OperatorSessionPanel
                activeIndex={presenter.state.activeIndex}
                activePanel={activeOperatorPanel}
                activeTemplate={activeTemplate}
                mode={presenter.state.mode}
                onPanelChange={showOperatorPanel}
                onRemove={presenter.removeEntry}
                onSelect={presenter.selectEntry}
                presenter={presenter}
                previousContent={presenter.previousContent}
                liveContent={presenter.activeContent}
                nextContent={presenter.nextContent}
                onPrevious={presenter.previous}
                onNext={presenter.next}
                queue={presenter.state.queue}
                customContentTemplates={customContentTemplates.templates}
                onAddCustomContentToPlaylist={addCustomContentToPlaylist}
                onPresentCustomContentNow={presentCustomContentNow}
                onSaveCustomContent={customContentLibrary.saveContent}
                onSaveCustomTemplate={customContentTemplates.saveTemplate}
              />
            </CollapsibleOperatorSection>
          </div>

          <Panel
            className="order-1 flex min-h-0 min-w-0 flex-col self-start overflow-y-auto xl:order-2"
            aria-label="live output preview"
          >
            <div className="grid shrink-0 gap-3 sm:flex sm:items-start sm:justify-between">
              <SectionHeading
                eyebrow="Preview"
                title={presenter.activeContent?.title ?? 'Al-Fatihah 1:1'}
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => presenter.previous()}
                  size="icon"
                  aria-label="Previous"
                >
                  <ArrowLeft aria-hidden="true" size={18} />
                </Button>
                <Button
                  intent="primary"
                  onClick={() => presenter.next()}
                  aria-label="Next"
                >
                  Next
                  <ArrowRight aria-hidden="true" size={18} />
                </Button>
              </div>
            </div>

            <div className="mt-4 shrink-0">
              {activeFrame ? (
                <OutputPreviewFrame
                  className="w-full"
                  frame={activeFrame}
                  display={presenter.state.display}
                  busyBackground
                  template={activeTemplate ?? undefined}
                />
              ) : (
                <div className="grid aspect-video w-full place-items-center rounded-panel bg-ink text-surface">
                  Ready to present
                </div>
              )}
            </div>

            <div className="mt-3 shrink-0 rounded-panel border border-line bg-soft p-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  intent={presenter.state.display.showArabic ? 'primary' : 'secondary'}
                  onClick={() =>
                    presenter.setDisplay({
                      showArabic: !presenter.state.display.showArabic,
                    })
                  }
                >
                  <Languages aria-hidden="true" size={16} />
                  Arabic
                </Button>
                <Button
                  intent={
                    presenter.state.display.showTranslation ? 'primary' : 'secondary'
                  }
                  onClick={() =>
                    presenter.setDisplay({
                      showTranslation: !presenter.state.display.showTranslation,
                    })
                  }
                >
                  <Eye aria-hidden="true" size={16} />
                  Translation
                </Button>
              </div>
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
    </main>
  )
}

function ModeToggle({
  mode,
  onModeChange,
}: {
  mode: 'playlist' | 'source-browse'
  onModeChange: (mode: 'playlist' | 'source-browse') => void
}) {
  const options = [
    {
      icon: <BookOpen aria-hidden="true" size={14} />,
      label: 'Browse',
      mode: 'source-browse' as const,
    },
    {
      icon: <ListMusic aria-hidden="true" size={14} />,
      label: 'Playlist',
      mode: 'playlist' as const,
    },
  ]

  return (
    <div
      aria-label="Presentation mode"
      className="inline-flex rounded-compact border border-line bg-surface p-1"
      role="group"
    >
      {options.map((option) => {
        const active = option.mode === mode

        return (
          <button
            aria-pressed={active}
            className={[
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-compact border px-2.5 text-sm font-semibold transition-colors',
              active
                ? 'border-blue/45 bg-blue/15 text-ink'
                : 'border-transparent text-muted hover:bg-soft hover:text-ink',
            ].join(' ')}
            key={option.mode}
            onClick={() => onModeChange(option.mode)}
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
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left xl:hidden"
        onClick={onToggle}
        type="button"
      >
        <span className="min-w-0">
          <span className="block text-xs font-bold uppercase text-muted">{eyebrow}</span>
          <span className="block truncate text-lg font-bold text-ink">{title}</span>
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
        <div className="hidden xl:block">
          <SectionHeading eyebrow={eyebrow} title={title} />
        </div>
      ) : null}

      <div
        className={[open ? 'flex' : 'hidden', 'min-h-0 flex-1 flex-col xl:flex'].join(
          ' ',
        )}
      >
        {children}
      </div>
    </Panel>
  )
}

function ContextCard({
  actionIcon,
  active = false,
  item,
  label,
  onActivate,
}: {
  actionIcon?: ReactNode
  active?: boolean
  item: ContentItem | null
  label: string
  onActivate?: () => void
}) {
  const interactive = Boolean(item && onActivate)
  const className = [
    'grid items-center gap-3 rounded-compact border p-3 text-left transition-colors',
    actionIcon ? 'grid-cols-[82px_minmax(0,1fr)_auto]' : 'grid-cols-[82px_minmax(0,1fr)]',
    active
      ? 'border-ink bg-ink text-surface'
      : interactive
        ? 'border-line bg-surface hover:border-saffron hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron'
        : 'border-line bg-surface',
    interactive ? 'cursor-pointer' : '',
  ].join(' ')

  const content = (
    <>
      <p
        className={[
          'text-xs font-semibold uppercase tracking-[0.14em]',
          active ? 'text-surface/60' : 'text-muted',
        ].join(' ')}
      >
        {label}
      </p>
      <div className="min-w-0">
        <p className="truncate text-base font-bold">{item?.title ?? 'None'}</p>
        {item ? (
          <p
            className={[
              'truncate text-sm',
              active ? 'text-surface/70' : 'text-muted',
            ].join(' ')}
          >
            {getContentSummary(item)}
          </p>
        ) : null}
      </div>
      {actionIcon ? (
        <span
          className={[
            'grid size-8 place-items-center rounded-full border',
            interactive
              ? 'border-line bg-soft text-ink'
              : 'border-line bg-surface text-muted',
          ].join(' ')}
        >
          {actionIcon}
        </span>
      ) : null}
    </>
  )

  if (interactive) {
    return (
      <button
        aria-label={`Go to ${label.toLowerCase()}: ${item?.title ?? ''}`}
        className={className}
        onClick={onActivate}
        type="button"
      >
        {content}
      </button>
    )
  }

  return <div className={className}>{content}</div>
}

function OperatorSessionPanel({
  activePanel,
  activeIndex,
  activeTemplate,
  customContentTemplates,
  liveContent,
  mode,
  nextContent,
  onAddCustomContentToPlaylist,
  onNext,
  onPanelChange,
  onPrevious,
  onPresentCustomContentNow,
  previousContent,
  onRemove,
  onSaveCustomContent,
  onSaveCustomTemplate,
  onSelect,
  presenter,
  queue,
}: {
  activePanel: OperatorPanelTab
  activeIndex: number
  activeTemplate: ResolvedDisplayTemplate | null
  customContentTemplates: readonly CustomContentTemplate[]
  liveContent: ContentItem | null
  mode: 'playlist' | 'source-browse'
  nextContent: ContentItem | null
  onAddCustomContentToPlaylist: (
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ) => void
  onNext: () => void
  onPanelChange: (panel: OperatorPanelTab) => void
  onPrevious: () => void
  onPresentCustomContentNow: (
    item: ContentItem,
    preferredOutputLook: OutputLookKind,
  ) => void
  previousContent: ContentItem | null
  onRemove: (entryId: string) => void
  onSaveCustomContent: (input: CustomContentDraftInput) => ContentItem
  onSaveCustomTemplate: (input: CustomContentTemplateInput) => CustomContentTemplate
  onSelect: (index: number) => void
  presenter: ReturnType<typeof usePresenterSession>
  queue: ReturnType<typeof usePresenterSession>['state']['queue']
}) {
  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col xl:mt-4">
      <div
        aria-label="Session panel"
        className="grid grid-cols-2 gap-2 rounded-compact border border-line bg-soft p-1 sm:grid-cols-4"
        role="group"
      >
        <Button
          aria-pressed={activePanel === 'context'}
          intent={activePanel === 'context' ? 'primary' : 'quiet'}
          onClick={() => onPanelChange('context')}
          size="sm"
        >
          <ArrowRight aria-hidden="true" size={16} />
          Context
        </Button>
        <Button
          aria-pressed={activePanel === 'playlist'}
          intent={activePanel === 'playlist' ? 'primary' : 'quiet'}
          onClick={() => onPanelChange('playlist')}
          size="sm"
        >
          <ListMusic aria-hidden="true" size={16} />
          Playlist
        </Button>
        <Button
          aria-pressed={activePanel === 'display'}
          intent={activePanel === 'display' ? 'primary' : 'quiet'}
          onClick={() => onPanelChange('display')}
          size="sm"
        >
          <Type aria-hidden="true" size={16} />
          Display
        </Button>
        <Button
          aria-pressed={activePanel === 'create'}
          intent={activePanel === 'create' ? 'primary' : 'quiet'}
          onClick={() => onPanelChange('create')}
          size="sm"
        >
          <FilePlus2 aria-hidden="true" size={16} />
          Create
        </Button>
      </div>

      <div
        className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1"
        data-session-panel-body="true"
      >
        {activePanel === 'context' ? (
          <ContextPanel
            liveContent={liveContent}
            nextContent={nextContent}
            onNext={onNext}
            onPrevious={onPrevious}
            previousContent={previousContent}
          />
        ) : activePanel === 'playlist' ? (
          <PlaylistPanel
            activeIndex={activeIndex}
            mode={mode}
            onRemove={onRemove}
            onSelect={onSelect}
            queue={queue}
          />
        ) : activePanel === 'display' ? (
          <DisplaySettingsPanel presenter={presenter} template={activeTemplate} />
        ) : (
          <CustomContentPanel
            onAddToPlaylist={onAddCustomContentToPlaylist}
            onPresentNow={onPresentCustomContentNow}
            onSave={onSaveCustomContent}
            onSaveTemplate={onSaveCustomTemplate}
            templates={customContentTemplates}
          />
        )}
      </div>
    </div>
  )
}

function ContextPanel({
  liveContent,
  nextContent,
  onNext,
  onPrevious,
  previousContent,
}: {
  liveContent: ContentItem | null
  nextContent: ContentItem | null
  onNext: () => void
  onPrevious: () => void
  previousContent: ContentItem | null
}) {
  return (
    <div className="grid gap-2">
      <ContextCard
        actionIcon={<ArrowLeft aria-hidden="true" size={16} />}
        label="Previous"
        item={previousContent}
        onActivate={onPrevious}
      />
      <ContextCard active label="Live now" item={liveContent} />
      <ContextCard
        actionIcon={<ArrowRight aria-hidden="true" size={16} />}
        label="Next"
        item={nextContent}
        onActivate={onNext}
      />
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
                  <span className="block truncate text-base font-bold">
                    {entry.title}
                  </span>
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
  presenter,
  template,
}: {
  presenter: ReturnType<typeof usePresenterSession>
  template: ResolvedDisplayTemplate | null
}) {
  const display = presenter.state.display
  const templateFamilies = builtInDisplayTemplateCatalog.families
  const automaticTemplateMeta = display.templateFamilyId
    ? 'Source default'
    : (template?.family.title ?? 'Built-in default')

  return (
    <div className="space-y-5">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Template</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              {display.templateFamilyId
                ? 'Manual session choice'
                : `Automatic: ${template?.family.title ?? 'Safe fallback'}`}
            </p>
          </div>
          {display.templateFamilyId ? (
            <Button
              intent="secondary"
              onClick={() => presenter.setDisplay({ templateFamilyId: null })}
              size="sm"
            >
              Use automatic
            </Button>
          ) : null}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <TemplateChoice
            active={!display.templateFamilyId}
            description="Best match for the current source or work."
            meta={automaticTemplateMeta}
            onClick={() => presenter.setDisplay({ templateFamilyId: null })}
            title="Automatic"
          />
          {templateFamilies.map((family) => (
            <TemplateChoice
              active={family.id === display.templateFamilyId}
              description={family.description ?? 'Built-in display style.'}
              key={family.id}
              meta={formatTemplateTags(family.tags)}
              onClick={() => presenter.setDisplay({ templateFamilyId: family.id })}
              title={family.title}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold">Layout</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {outputLookKinds.map((kind) => (
            <LayoutChoice
              active={kind === display.outputLook}
              aria-label={`Use ${layoutCopy[kind].title} layout`}
              className="min-h-[76px] gap-1.5 p-2.5 [&>span:nth-child(2)]:line-clamp-2"
              description={layoutCopy[kind].description}
              key={kind}
              meta={
                defaultOutputLooks[kind].allowTransparentBackground ? 'Keyable' : 'Fill'
              }
              onClick={() => presenter.setOutputLook(kind)}
              title={layoutCopy[kind].title}
            />
          ))}
        </div>
      </section>

      <section className="grid gap-3 rounded-panel border border-line bg-surface p-3">
        <h2 className="text-sm font-bold">Text</h2>
        <FontStepper
          label="Arabic"
          onChange={(value) => presenter.setDisplay({ arabicFontSize: value })}
          value={display.arabicFontSize}
        />
        <FontStepper
          label="Translation"
          onChange={(value) => presenter.setDisplay({ translationFontSize: value })}
          value={display.translationFontSize}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input
              checked={display.autoResize}
              onChange={(event) =>
                presenter.setDisplay({ autoResize: event.target.checked })
              }
              type="checkbox"
            />
            Auto resize oversized text
          </label>
          <label
            className="flex items-center gap-2 text-xs font-bold uppercase text-muted"
            title="Auto resize may shrink text down to this size to keep it inside the selected layout."
          >
            Min
            <input
              aria-label="Minimum auto resize font size"
              className="h-9 w-16 rounded-compact border border-line bg-surface px-2 text-center text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
              inputMode="numeric"
              max={48}
              min={8}
              onChange={(event) =>
                presenter.setDisplay({
                  minimumAutoResizeFontSize: clamp(Number(event.target.value), 8, 48),
                })
              }
              type="number"
              value={display.minimumAutoResizeFontSize}
            />
            px
          </label>
        </div>
      </section>
    </div>
  )
}

function TemplateChoice({
  active,
  description,
  meta,
  onClick,
  title,
}: {
  active: boolean
  description: string
  meta: string
  onClick: () => void
  title: string
}) {
  return (
    <button
      aria-pressed={active}
      className={[
        'grid min-h-[72px] cursor-pointer gap-1 rounded-panel border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-saffron bg-saffron/10 text-ink'
          : 'border-line bg-surface hover:border-saffron hover:bg-soft',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      <span className="block text-sm font-bold">{title}</span>
      <span className="block text-xs text-muted">{description}</span>
      <span
        className={[
          'block truncate text-xs font-semibold',
          active ? 'text-saffron' : 'text-red',
        ].join(' ')}
      >
        {meta}
      </span>
    </button>
  )
}

function formatTemplateTags(tags: readonly { label: string }[]): string {
  return tags
    .slice(0, 2)
    .map((tag) => tag.label)
    .join(' / ')
}

function FontStepper({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: number) => void
  value: number
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <Button onClick={() => onChange(clamp(value - 2, 16, 96))} size="sm">
          -
        </Button>
        <span className="w-10 text-center text-sm font-bold">{value}</span>
        <Button onClick={() => onChange(clamp(value + 2, 16, 96))} size="sm">
          +
        </Button>
      </div>
    </div>
  )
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

function shouldSearchCustomContent(filter: PresenterSearchFilter): boolean {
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

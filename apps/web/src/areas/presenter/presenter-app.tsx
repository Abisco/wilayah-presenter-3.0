import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { outputLookKinds } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'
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
  Languages,
  ListMusic,
  MonitorPlay,
  Moon,
  Play,
  Plus,
  Search,
  Settings2,
  Sun,
  Trash2,
  Type,
} from 'lucide-react'

import { getBrowserStorage } from '../../lib/browser-storage'
import { OutputFrame } from './components'
import {
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'
import { getContentSummary, searchPhaseOneContent } from './services/phase-one-content'

type OperatorTheme = 'light' | 'dark'

const operatorThemeStorageKey = 'wilayah-presenter:v3:operator-theme'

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
  const contentLibrary = usePhaseOneContentLibrary()
  const presenter = usePresenterSession(contentLibrary.quran)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const storage = useMemo(() => getBrowserStorage(), [])
  const [searchTerm, setSearchTerm] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [focusedSearchIndex, setFocusedSearchIndex] = useState(0)
  const [searchSectionOpen, setSearchSectionOpen] = useState(false)
  const [navigationSectionOpen, setNavigationSectionOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [operatorTheme, setOperatorTheme] = useState<OperatorTheme>(() =>
    readPersistedOperatorTheme(storage),
  )
  const searchResults = useMemo(
    () => searchPhaseOneContent(searchTerm, contentLibrary.quran),
    [contentLibrary.quran, searchTerm],
  )
  const activeFrame = presenter.activeContent
    ? buildPresentationFrame({
        content: presenter.activeContent,
        look: defaultOutputLooks[presenter.state.display.outputLook],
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

  const focusedSearchResult = searchResults[focusedSearchIndex] ?? searchResults[0]
  const normalizedSearchTerm = searchTerm.trim()

  function presentSearchResult(result: ContentItem): void {
    presenter.presentContentNow(result)
    setSearchOpen(false)
    setSearchTerm('')
    searchInputRef.current?.blur()
  }

  function addSearchResult(result: ContentItem): void {
    presenter.addContentToQueue(result)
    setPlaylistOpen(true)
    searchInputRef.current?.blur()
  }

  function toggleOperatorTheme(): void {
    setOperatorTheme((theme) => (theme === 'dark' ? 'light' : 'dark'))
  }

  function setPresentationMode(mode: 'playlist' | 'quran-browse'): void {
    if (mode === 'playlist' && presenter.state.queue.length === 0) {
      setPlaylistOpen(true)
      return
    }

    presenter.setMode(mode)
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
    <main className="h-svh overflow-hidden bg-paper text-ink" data-theme={operatorTheme}>
      <div className="mx-auto flex h-full max-w-[1500px] flex-col px-4 py-3 md:px-5">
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
            <ModeToggle
              mode={presenter.state.mode}
              onModeChange={setPresentationMode}
            />
            <Button onClick={() => setPlaylistOpen(true)}>
              <ListMusic aria-hidden="true" size={18} />
              {presenter.state.queue.length}
            </Button>
            <Button
              onClick={() => setSettingsOpen(true)}
              size="icon"
              aria-label="Settings"
            >
              <Settings2 aria-hidden="true" size={18} />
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

        <section className="grid min-h-0 flex-1 gap-4 overflow-y-auto xl:grid-cols-[minmax(360px,0.78fr)_minmax(520px,1.22fr)] xl:overflow-visible">
          <div className="order-2 grid min-h-0 content-start gap-4 xl:order-1">
            <CollapsibleOperatorSection
              ariaLabel="Quran search"
              className="relative z-20 overflow-visible"
              eyebrow="Search"
              onToggle={() => setSearchSectionOpen((open) => !open)}
              open={searchSectionOpen}
              title="Find and present"
            >
              <div className="mt-4">
                <TextField
                  ref={searchInputRef}
                  label="Quran reference or text"
                  leading={<Search aria-hidden="true" size={18} />}
                  onChange={(event) => {
                    setSearchTerm(event.target.value)
                    setFocusedSearchIndex(0)
                    setSearchOpen(Boolean(event.target.value.trim()))
                    setSearchSectionOpen(true)
                  }}
                  onFocus={() => setSearchOpen(Boolean(searchTerm.trim()))}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Try 36, Yasin, 17:80, or worthy entrance"
                  value={searchTerm}
                />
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
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                            <BookOpen aria-hidden="true" size={14} />
                            Quran
                          </p>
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
              ariaLabel="navigation context"
              desktopHeader={false}
              eyebrow="Context"
              onToggle={() => setNavigationSectionOpen((open) => !open)}
              open={navigationSectionOpen}
              title="Previous / live / next"
            >
              <div className="mt-3 grid gap-2 xl:mt-0">
                <ContextCard
                  actionIcon={<ArrowLeft aria-hidden="true" size={16} />}
                  label="Previous"
                  item={presenter.previousContent}
                  onActivate={presenter.previous}
                />
                <ContextCard active label="Live now" item={presenter.activeContent} />
                <ContextCard
                  actionIcon={<ArrowRight aria-hidden="true" size={16} />}
                  label="Next"
                  item={presenter.nextContent}
                  onActivate={presenter.next}
                />
              </div>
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

            <div className="mt-4 shrink-0 overflow-hidden rounded-panel bg-ink">
              {activeFrame ? (
                <OutputFrame
                  className="w-full"
                  frame={activeFrame}
                  display={presenter.state.display}
                  busyBackground
                  surface="operator-preview"
                />
              ) : (
                <div className="grid h-full place-items-center text-surface">
                  Ready to present
                </div>
              )}
            </div>

            <div className="mt-3 grid shrink-0 gap-2 rounded-panel border border-line bg-soft p-3 sm:grid-cols-[1fr_auto] sm:items-center">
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
              <Button onClick={() => setSettingsOpen(true)}>
                <Type aria-hidden="true" size={16} />
                Display
              </Button>
            </div>
          </Panel>
        </section>
      </div>

      {playlistOpen ? (
        <PlaylistDrawer
          activeIndex={presenter.state.activeIndex}
          mode={presenter.state.mode}
          onClose={() => setPlaylistOpen(false)}
          onRemove={presenter.removeEntry}
          onSelect={presenter.selectEntry}
          queue={presenter.state.queue}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsDrawer onClose={() => setSettingsOpen(false)} presenter={presenter} />
      ) : null}
    </main>
  )
}

function ModeToggle({
  mode,
  onModeChange,
}: {
  mode: 'playlist' | 'quran-browse'
  onModeChange: (mode: 'playlist' | 'quran-browse') => void
}) {
  const options = [
    {
      icon: <BookOpen aria-hidden="true" size={14} />,
      label: 'Quran browse',
      mode: 'quran-browse' as const,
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

      <div className={[open ? 'block' : 'hidden', 'xl:block'].join(' ')}>{children}</div>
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
    actionIcon
      ? 'grid-cols-[82px_minmax(0,1fr)_auto]'
      : 'grid-cols-[82px_minmax(0,1fr)]',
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

  return (
    <div className={className}>
      {content}
    </div>
  )
}

function PlaylistDrawer({
  activeIndex,
  mode,
  onClose,
  onRemove,
  onSelect,
  queue,
}: {
  activeIndex: number
  mode: 'playlist' | 'quran-browse'
  onClose: () => void
  onRemove: (entryId: string) => void
  onSelect: (index: number) => void
  queue: ReturnType<typeof usePresenterSession>['state']['queue']
}) {
  return (
    <div className="fixed inset-0 z-40 bg-black/25">
      <button
        aria-label="Close playlist"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        type="button"
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col border-l border-line bg-paper p-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading eyebrow="Tonight" title="Session playlist" />
          <Button onClick={onClose}>Close</Button>
        </div>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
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
      </aside>
    </div>
  )
}

function SettingsDrawer({
  onClose,
  presenter,
}: {
  onClose: () => void
  presenter: ReturnType<typeof usePresenterSession>
}) {
  const display = presenter.state.display

  return (
    <div className="fixed inset-0 z-40 bg-black/25">
      <button
        aria-label="Close display settings"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        type="button"
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[520px] flex-col border-l border-line bg-paper p-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading eyebrow="Display" title="Output settings" />
          <Button onClick={onClose}>Close</Button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-5 overflow-y-auto">
          <section>
            <h2 className="text-sm font-bold">Layout</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {outputLookKinds.map((kind) => (
                <LayoutChoice
                  active={kind === display.outputLook}
                  aria-label={`Use ${layoutCopy[kind].title} layout`}
                  description={layoutCopy[kind].description}
                  key={kind}
                  meta={
                    defaultOutputLooks[kind].allowTransparentBackground
                      ? 'Keyable'
                      : 'Fill'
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
          </section>
        </div>
      </aside>
    </div>
  )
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

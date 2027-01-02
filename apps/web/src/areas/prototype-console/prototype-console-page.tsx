// PROTOTYPE (#200): throwaway, never merges. Route: /prototype/console (dev builds only).
//
// Question: which console layout do experienced AV operators find familiar and fast, and where
// do Hadith, Dua, Announcement and Quran sit?
// Plan: two structurally different layouts on one route, `?variant=a|b`, each in a
// `?monitors=single|dual` flavour, with fixture data and nothing wired to /output or any session.
//   A  v2-familiar: one screen, every control visible, shortcuts always on show.
//   B  grouped by content type: type tabs are the primary navigation, v2 controls kept visible.
//   C  final candidate: B restructured after review (tabs inside the library, fixed stage position).
// Extras for judging: `?res=1080|720|768` (output resolution, to see the #217 warning) and a
// light/dark console toggle (dim-hall check).
import { lazy, Suspense, useEffect } from 'react'

import { useConsoleModel, type OutputResolution } from './use-console-model'
import { useUrlParam } from './use-url-param'
import { VariantA } from './variant-a-v2-familiar'
import { VariantB } from './variant-b-grouped'
import { VariantC } from './variant-c-final'

const VariantD = lazy(() =>
  import('./d/variant-d').then((module) => ({ default: module.VariantD })),
)

const variants = ['d', 'c', 'b', 'a'] as const
const variantNames = {
  d: 'Realistic reset (phase A)',
  a: 'v2-familiar',
  b: 'Grouped by content type',
  c: 'Final candidate',
} as const
const monitorModes = ['single', 'dual'] as const
const resolutions = ['1080', '720', '768'] as const
const themes = ['light', 'dark'] as const
const views = ['console', 'inventory'] as const
const flags = ['0', '1'] as const
const chromeStates = ['closed', 'open'] as const

const resolutionSizes: Record<(typeof resolutions)[number], OutputResolution> = {
  '1080': { width: 1920, height: 1080 },
  '720': { width: 1280, height: 720 },
  '768': { width: 1024, height: 768 },
}

export function PrototypeConsolePage() {
  const [variant, setVariant] = useUrlParam('variant', 'd', variants)
  const [monitors, setMonitors] = useUrlParam('monitors', 'single', monitorModes)
  const [res, setRes] = useUrlParam('res', '1080', resolutions)
  const [theme, setTheme] = useUrlParam('theme', 'light', themes)
  const [view, setView] = useUrlParam('view', 'console', views)
  const [budget, setBudget] = useUrlParam('budget', '0', flags)
  const [chrome, setChrome] = useUrlParam('chrome', 'closed', chromeStates)
  // Variant D has its own model and key handler. A second live handler for the same keys made D's drop real key presses.
  const model = useConsoleModel(monitors, variant !== 'd')
  const resolution = resolutionSizes[res]
  // Variant D keeps the pill in the header's empty left area so it can never sit on top of a control.
  const chromePlace = variant === 'd' ? 'left-2 top-1.5 sm:left-44' : 'bottom-1 right-2'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    return () => {
      delete document.documentElement.dataset.theme
    }
  }, [theme])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null

      // Variant D uses Shift+Left and Right to skip Queue entries, so it switches variants from the pill only.
      if (
        variant === 'd' ||
        target?.closest('input, textarea, select, [contenteditable]') ||
        !event.shiftKey
      ) {
        return
      }

      const index = variants.indexOf(variant)

      if (event.key === 'ArrowLeft') {
        setVariant(variants[(index + variants.length - 1) % variants.length]!)
      } else if (event.key === 'ArrowRight') {
        setVariant(variants[(index + 1) % variants.length]!)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setVariant, variant])

  return (
    <>
      {variant === 'd' ? (
        <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
          <VariantD
            monitors={monitors}
            resolution={resolution}
            theme={theme}
            onTheme={setTheme}
            view={view}
            budget={budget === '1'}
          />
        </Suspense>
      ) : variant === 'a' ? (
        <VariantA model={model} resolution={resolution} />
      ) : variant === 'b' ? (
        <VariantB model={model} resolution={resolution} />
      ) : (
        <VariantC model={model} resolution={resolution} />
      )}

      {chrome === 'closed' ? (
        <button
          type="button"
          data-proto-chrome
          className={`fixed ${chromePlace} z-50 rounded-compact border border-line bg-surface/80 px-1.5 py-0.5 text-[10px] text-muted opacity-70 hover:opacity-100`}
          onClick={() => setChrome('open')}
        >
          ⚙ Prototype {variant.toUpperCase()}
        </button>
      ) : (
        <div
          data-proto-chrome
          className={`fixed ${chromePlace} z-50 flex max-w-[calc(100vw-1rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-compact bg-black px-3 py-1.5 text-[11px] text-white shadow-lg`}
        >
          <button
            type="button"
            aria-label="Previous variant"
            onClick={() =>
              setVariant(
                variants[
                  (variants.indexOf(variant) + variants.length - 1) % variants.length
                ]!,
              )
            }
          >
            ◀
          </button>
          <span className="min-w-28 text-center font-semibold">
            {variant.toUpperCase()} ({variantNames[variant]})
          </span>
          <button
            type="button"
            aria-label="Next variant"
            onClick={() =>
              setVariant(variants[(variants.indexOf(variant) + 1) % variants.length]!)
            }
          >
            ▶
          </button>
          <Segment
            label="Monitors"
            value={monitors}
            options={monitorModes}
            onChange={setMonitors}
          />
          <Segment label="Output" value={res} options={resolutions} onChange={setRes} />
          <Segment label="Theme" value={theme} options={themes} onChange={setTheme} />
          {variant === 'd' ? (
            <>
              <Segment label="View" value={view} options={views} onChange={setView} />
              <Segment
                label="Budget"
                value={budget}
                options={flags}
                onChange={setBudget}
              />
            </>
          ) : null}
          <button
            type="button"
            aria-label="Hide prototype controls"
            onClick={() => setChrome('closed')}
          >
            ✕
          </button>
        </div>
      )}
    </>
  )
}

function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (next: T) => void
}) {
  return (
    <span className="flex items-center gap-1 border-l border-white/30 pl-3">
      <span className="text-white/60">{label}</span>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          className={`rounded px-1.5 py-0.5 ${option === value ? 'bg-white text-black' : 'text-white/80'}`}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </span>
  )
}

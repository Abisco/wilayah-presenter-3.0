import { Button } from '@wilayah/ui/components'
import { Clock, MapPin, RefreshCw } from 'lucide-react'

import type { SalaatCountdownOption, SalaatPrayerTimesDay } from '../services'

export type SalaatLocationField = 'label' | 'latitude' | 'longitude'

export interface SalaatLocationForm {
  label: string
  latitude: string
  longitude: string
}

export type SalaatStatusMessage = { tone: 'info' | 'error'; text: string }

export function SalaatCountdownControls({
  isLoading,
  isRequestingLocation,
  locationInput,
  onApplyOption,
  onLoadTimings,
  onLocationInputChange,
  onRequestCurrentLocation,
  options,
  prayerTimesDay,
  salaatDerivedDraft,
  statusMessage,
}: {
  isLoading: boolean
  isRequestingLocation: boolean
  locationInput: SalaatLocationForm
  onApplyOption: (option: SalaatCountdownOption) => void
  onLoadTimings: () => void
  onLocationInputChange: (field: SalaatLocationField, value: string) => void
  onRequestCurrentLocation: () => void
  options: readonly SalaatCountdownOption[]
  prayerTimesDay: SalaatPrayerTimesDay | null
  salaatDerivedDraft: boolean
  statusMessage: SalaatStatusMessage | null
}) {
  return (
    <section
      aria-label="Countdown to Salaat"
      className="grid gap-2 rounded-compact border border-line bg-soft p-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">
          <Clock aria-hidden="true" size={14} />
          Countdown to Salaat
        </h3>
        {salaatDerivedDraft ? (
          <span className="rounded-full border border-green/25 bg-green/10 px-2 py-0.5 text-[11px] font-bold text-green">
            Ready
          </span>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2 @sm:grid-cols-[minmax(0,1fr)_96px_96px]">
        <label className="col-span-2 grid min-w-0 gap-1 @sm:col-span-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
            Place
          </span>
          <input
            className="h-9 w-full min-w-0 rounded-compact border border-line bg-surface px-2 text-sm text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            onChange={(event) => onLocationInputChange('label', event.target.value)}
            placeholder="Masjid"
            value={locationInput.label}
          />
        </label>
        <label className="grid min-w-0 gap-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
            Lat
          </span>
          <input
            className="h-9 w-full min-w-0 rounded-compact border border-line bg-surface px-2 text-sm tabular-nums text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            inputMode="decimal"
            onChange={(event) => onLocationInputChange('latitude', event.target.value)}
            value={locationInput.latitude}
          />
        </label>
        <label className="grid min-w-0 gap-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
            Lng
          </span>
          <input
            className="h-9 w-full min-w-0 rounded-compact border border-line bg-surface px-2 text-sm tabular-nums text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
            inputMode="decimal"
            onChange={(event) => onLocationInputChange('longitude', event.target.value)}
            value={locationInput.longitude}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Button
            disabled={isRequestingLocation || isLoading}
            onClick={onRequestCurrentLocation}
            size="sm"
            type="button"
          >
            <MapPin aria-hidden="true" size={15} />
            {isRequestingLocation ? 'Locating' : 'Use current location'}
          </Button>
          <Button
            disabled={isLoading || isRequestingLocation}
            onClick={onLoadTimings}
            size="sm"
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} />
            {isLoading ? 'Loading' : 'Load timings'}
          </Button>
        </div>
        {prayerTimesDay ? (
          <p className="text-[11px] font-semibold text-muted">
            {(prayerTimesDay.location ?? locationInput.label) || 'Selected location'}
          </p>
        ) : null}
      </div>
      {statusMessage ? (
        <p
          aria-live="polite"
          className={[
            'rounded-compact border px-2 py-1.5 text-xs font-semibold',
            statusMessage.tone === 'error'
              ? 'border-red/30 bg-red/10 text-red'
              : 'border-blue/30 bg-blue/10 text-ink',
          ].join(' ')}
        >
          {statusMessage.text}
        </p>
      ) : null}
      {options.length > 0 ? (
        <div className="grid gap-1" role="list">
          {options.map((option) => (
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-compact border border-line bg-surface px-2 py-1.5"
              key={option.id}
              role="listitem"
            >
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-ink">{option.label}</p>
                  {option.isCurrentCandidate ? (
                    <span className="rounded-full bg-saffron/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink">
                      Next
                    </span>
                  ) : null}
                </div>
                <p className="text-xs font-semibold text-muted">
                  {option.localTime} - {getSalaatOptionStatusLabel(option)}
                </p>
              </div>
              <Button
                disabled={option.status !== 'upcoming'}
                onClick={() => onApplyOption(option)}
                size="sm"
                title={option.unavailableReason ?? `Use ${option.label}`}
                type="button"
              >
                Use
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function getSalaatOptionStatusLabel(option: SalaatCountdownOption): string {
  if (option.status === 'past') {
    return 'Past'
  }

  if (option.status === 'too_far') {
    return 'More than 12h away'
  }

  return `In ${formatRemainingDuration(option.remainingSeconds)}`
}

function formatRemainingDuration(totalSeconds: number): string {
  const totalMinutes = Math.max(1, Math.ceil(totalSeconds / 60))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) {
    return `${minutes} min`
  }

  if (minutes === 0) {
    return `${hours} hr`
  }

  return `${hours} hr ${minutes} min`
}

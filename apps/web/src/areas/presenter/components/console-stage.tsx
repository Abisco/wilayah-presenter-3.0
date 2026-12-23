import { useState } from 'react'
import type { ReactNode } from 'react'

import type { BackgroundAsset, ResolvedDisplayTemplate } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'
import { Panel } from '@wilayah/ui/components'

import { textFitAtMaximum } from '../services'
import type { PresenterDisplaySettings, TextFitResult } from '../services'
import { ConsoleActionRow } from './console-action-row'
import type { ConsoleActionRowProps } from './console-action-row'
import { ConsoleStatusRow } from './console-status-row'
import type { ConsoleStatusRowProps } from './console-status-row'
import { OutputPreviewFrame } from './output-preview-frame'
import { TextFitWarning } from './text-fit-warning'

export interface ConsoleStageProps {
  actions: ConsoleActionRowProps
  children?: ReactNode
  /** Below the width where the Queue is beside the stage: Start, kept near the hall. */
  queueBar?: ReactNode
  preview: {
    backgroundAsset: BackgroundAsset | null | undefined
    display: PresenterDisplaySettings
    frame: PresentationFrame | null
    onDisplayChange: (display: Partial<PresenterDisplaySettings>) => void
    overlay: ReactNode
    overlayPlacement: 'frame' | 'panel'
    template: ResolvedDisplayTemplate | undefined
  }
  status: ConsoleStatusRowProps
}

/**
 * Status row, preview, action row and the text-size warning slot, in that order and each
 * at a fixed height. The preview shows the selection; the hall may be showing something else.
 */
export function ConsoleStage({
  actions,
  children,
  preview,
  queueBar,
  status,
}: ConsoleStageProps) {
  const [textFit, setTextFit] = useState<TextFitResult>(textFitAtMaximum)
  const { frame } = preview

  return (
    <Panel
      aria-label="selected slide preview"
      className="console-stage-scroll order-1 flex min-h-0 min-w-0 flex-col gap-2 self-start p-3 lg:order-2 xl:h-full xl:self-stretch xl:overflow-y-auto"
    >
      <ConsoleStatusRow {...status} />
      {/* A fixed 16:9 slot: the preview is letterboxed inside it, so the stage below never
          moves when the output window has another aspect ratio. */}
      <div
        className="presenter-preview-stage grid aspect-video w-full xl:max-h-[calc(100dvh-20.5rem)] xl:min-h-40 shrink-0 place-items-center overflow-hidden rounded-panel bg-ink [container-type:size]"
        data-console-preview="true"
      >
        {frame ? (
          <OutputPreviewFrame
            contain
            backgroundAsset={preview.backgroundAsset}
            busyBackground
            display={preview.display}
            frame={frame}
            labelPrefix="Selected slide"
            onTextFitChange={setTextFit}
            overlay={preview.overlay}
            overlayPlacement={preview.overlayPlacement}
            template={preview.template}
          />
        ) : (
          // No frame means the selection has not been fetched yet, never that it is ready.
          <div
            aria-busy={!status.contentFailed}
            className="grid size-full place-items-center px-6 text-center text-surface"
            data-console-preview-state={status.contentFailed ? 'failed' : 'loading'}
            role={status.contentFailed ? 'alert' : undefined}
          >
            {status.contentFailed
              ? 'This slide could not be loaded because the Quran text failed to load. The hall shows its background only. Retry from the Library.'
              : 'Loading the selected slide'}
          </div>
        )}
      </div>
      <ConsoleActionRow {...actions} />
      {frame ? (
        <TextFitWarning
          display={preview.display}
          frame={frame}
          onChange={preview.onDisplayChange}
          selectionOnAir={actions.selectionOnAir}
          textFit={textFit}
        />
      ) : (
        <div className="mt-2 h-28 shrink-0 sm:h-14" data-text-fit-warning-slot="true" />
      )}
      {queueBar}
      {children}
    </Panel>
  )
}

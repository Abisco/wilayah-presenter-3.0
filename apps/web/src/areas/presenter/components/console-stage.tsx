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
export function ConsoleStage({ actions, children, preview, status }: ConsoleStageProps) {
  const [textFit, setTextFit] = useState<TextFitResult>(textFitAtMaximum)
  const { frame } = preview

  return (
    <Panel
      aria-label="selected slide preview"
      className="order-1 flex min-h-0 min-w-0 flex-col gap-2 self-start overflow-y-auto p-3 lg:order-2 lg:h-full lg:self-stretch"
    >
      <ConsoleStatusRow {...status} />
      <div className="presenter-preview-stage shrink-0" data-console-preview="true">
        {frame ? (
          <OutputPreviewFrame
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
          <div className="grid aspect-video w-full place-items-center rounded-panel bg-ink text-surface">
            Ready to present
          </div>
        )}
      </div>
      <ConsoleActionRow {...actions} />
      {frame ? (
        <TextFitWarning
          display={preview.display}
          frame={frame}
          onChange={preview.onDisplayChange}
          textFit={textFit}
        />
      ) : (
        <div className="mt-2 h-28 sm:h-14" data-text-fit-warning-slot="true" />
      )}
      {children}
    </Panel>
  )
}

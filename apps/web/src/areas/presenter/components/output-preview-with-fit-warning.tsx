import { useState } from 'react'

import {
  textFitAtMaximum,
  type PresenterDisplaySettings,
  type TextFitResult,
} from '../services'
import { OutputPreviewFrame, type OutputPreviewFrameProps } from './output-preview-frame'
import { TextFitWarning } from './text-fit-warning'

export interface OutputPreviewWithFitWarningProps extends OutputPreviewFrameProps {
  onDisplayChange: (display: Partial<PresenterDisplaySettings>) => void
}

export function OutputPreviewWithFitWarning({
  onDisplayChange,
  ...previewProps
}: OutputPreviewWithFitWarningProps) {
  const [textFit, setTextFit] = useState<TextFitResult>(textFitAtMaximum)

  return (
    <>
      <OutputPreviewFrame {...previewProps} onTextFitChange={setTextFit} />
      <TextFitWarning
        display={previewProps.display}
        frame={previewProps.frame}
        onChange={onDisplayChange}
        textFit={textFit}
      />
    </>
  )
}

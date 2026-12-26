import { MockOutput, type MockLook } from '../mock-output'
import { fontFamilies, type ModelD, type OutputResolution } from './model'

function mockLook(model: ModelD): MockLook {
  const { look } = model

  return {
    boxColor: look.boxColor,
    boxOpacity: look.boxOpacity,
    arabicColor: look.arabicColor,
    englishColor: look.englishColor,
    metaColor: look.metaColor,
    arabicFont: fontFamilies[look.font],
  }
}

export function Output({
  model,
  slide,
  resolution,
  onFit,
  className,
  marks,
}: {
  model: ModelD
  slide: ModelD['slide']
  resolution: OutputResolution
  onFit: Parameters<typeof MockOutput>[0]['onFit']
  className?: string
  marks: ModelD['liveMarks']
}) {
  return (
    <MockOutput
      slide={slide}
      layout={model.layout}
      background={model.background}
      arabicPx={model.arabicPx}
      englishPx={model.englishPx}
      lineSpacing={model.look.spacing}
      showArabic={model.showArabic}
      showEnglish={model.showEnglish}
      resolution={resolution}
      look={mockLook(model)}
      marks={marks}
      minPx={{
        arabic: (26 * resolution.height) / 1080,
        english: (18 * resolution.height) / 1080,
      }}
      onFit={onFit}
      className={className}
    />
  )
}

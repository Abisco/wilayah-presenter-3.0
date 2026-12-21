import type { PresenterDisplaySettings, TextFitLanguage } from './presenter-state'
import type { TextFitResult } from './text-fit'

export interface TextFitAlert {
  kind: 'below_floor' | 'overflow'
  px: number
}

export interface ShowOnlyActionsInput {
  display: Pick<PresenterDisplaySettings, 'showArabic' | 'showTranslation'>
  hasSourceText: boolean
  hasTranslationText: boolean
}

export type ShowOnlyActions = Record<TextFitLanguage, { disabled: boolean }>

export function getTextFitWarning(textFit: TextFitResult): TextFitAlert | null {
  if (textFit.kind === 'scaled') {
    return null
  }

  return { kind: textFit.kind, px: textFit.px }
}

export function getShowOnlyChange(
  language: TextFitLanguage,
): Pick<PresenterDisplaySettings, 'showArabic' | 'showTranslation'> {
  return {
    showArabic: language === 'arabic',
    showTranslation: language === 'translation',
  }
}

// An action stays visible but disabled when it could not change the output, so
// the warning slot keeps the same shape for every slide.
export function getShowOnlyActions({
  display,
  hasSourceText,
  hasTranslationText,
}: ShowOnlyActionsInput): ShowOnlyActions {
  const sourceShows = display.showArabic && hasSourceText
  const translationShows = display.showTranslation && hasTranslationText

  return {
    arabic: { disabled: !hasSourceText || (sourceShows && !translationShows) },
    translation: { disabled: !hasTranslationText || (translationShows && !sourceShows) },
  }
}

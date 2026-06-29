import type { PresenterDisplaySettings } from '../services'

export type LanguageOutputMode = 'both' | 'arabic' | 'english'

export function getLanguageOutputMode(
  display: Pick<PresenterDisplaySettings, 'showArabic' | 'showTranslation'>,
): LanguageOutputMode {
  if (display.showArabic && !display.showTranslation) {
    return 'arabic'
  }

  if (!display.showArabic && display.showTranslation) {
    return 'english'
  }

  return 'both'
}

export function getLanguageOutputDisplayPatch(
  mode: LanguageOutputMode,
): Pick<PresenterDisplaySettings, 'showArabic' | 'showTranslation'> {
  return {
    showArabic: mode !== 'english',
    showTranslation: mode !== 'arabic',
  }
}

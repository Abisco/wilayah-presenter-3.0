import type { PresenterDisplaySettings } from '../services'

export type TextFitLanguage = 'arabic' | 'translation'

export function getNextTextFitAutoResizeSettings(
  display: PresenterDisplaySettings,
  language: TextFitLanguage,
  checked: boolean,
): Pick<
  PresenterDisplaySettings,
  'autoResize' | 'autoResizeArabic' | 'autoResizeTranslation' | 'textFitMode'
> {
  const nextAutoResizeArabic = language === 'arabic' ? checked : display.autoResizeArabic
  const nextAutoResizeTranslation =
    language === 'translation' ? checked : display.autoResizeTranslation
  const nextAutoResize = nextAutoResizeArabic || nextAutoResizeTranslation

  return {
    autoResize: nextAutoResize,
    autoResizeArabic: nextAutoResizeArabic,
    autoResizeTranslation: nextAutoResizeTranslation,
    textFitMode: nextAutoResize ? 'target-region-autofit' : 'fixed',
  }
}

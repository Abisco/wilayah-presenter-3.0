export interface Look {
  bgImage: string
  preset: string
  boxColor: string
  arabicColor: string
  englishColor: string
  metaColor: string
  boxOpacity: number
  spacing: number
  placement: 'auto' | 'english' | 'arabic' | 'both'
  corner: 'none' | 'left' | 'right'
  font: 'naskh' | 'kufi' | 'amiri'
}

export const defaultLook: Look = {
  bgImage: 'auto',
  preset: 'karbala-dark',
  boxColor: '#000000',
  arabicColor: '#ffffff',
  englishColor: '#f7e19a',
  metaColor: '#b8b8b8',
  boxOpacity: 86,
  spacing: 1.4,
  placement: 'auto',
  corner: 'none',
  font: 'naskh',
}

const swatches = [
  { label: 'Black', value: '#000000' },
  { label: 'Chroma green', value: '#00b140' },
  { label: 'Navy', value: '#0f2a43' },
  { label: 'White', value: '#ffffff' },
]

export const backgroundSwatches = swatches

export function backgroundName(value: string): string {
  return swatches.find((swatch) => swatch.value === value)?.label ?? 'Custom'
}

export const fontFamilies: Record<Look['font'], string> = {
  naskh: "'Noto Naskh Arabic','Scheherazade New','Geeza Pro',serif",
  kufi: "'Noto Kufi Arabic','Geeza Pro',sans-serif",
  amiri: "Amiri,'Geeza Pro',serif",
}

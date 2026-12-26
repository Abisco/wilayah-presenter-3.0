export interface Look {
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

// The one fixed set of backgrounds that ships with the app: solid colours, then built-in images.
const swatches = [
  { label: 'Black', value: '#000000' },
  { label: 'Chroma green', value: '#00b140' },
  { label: 'Navy', value: '#0f2a43' },
  { label: 'White', value: '#ffffff' },
  {
    label: 'Minaret dusk',
    value: 'linear-gradient(180deg,#0b1d3a 0%,#6d4a77 60%,#e08a4a 100%)',
  },
  {
    label: 'Green dome',
    value: 'radial-gradient(circle at 50% 130%,#2c9a63 0%,#0a3322 60%,#031a10 100%)',
  },
  {
    label: 'Calligraphy',
    value: 'repeating-linear-gradient(45deg,#2b2417 0 14px,#3b3120 14px 28px)',
  },
]

export const backgroundSwatches = swatches

export function backgroundName(value: string): string {
  return swatches.find((swatch) => swatch.value === value)?.label ?? 'Black'
}

export const fontFamilies: Record<Look['font'], string> = {
  naskh: "'Noto Naskh Arabic','Scheherazade New','Geeza Pro',serif",
  kufi: "'Noto Kufi Arabic','Geeza Pro',sans-serif",
  amiri: "Amiri,'Geeza Pro',serif",
}

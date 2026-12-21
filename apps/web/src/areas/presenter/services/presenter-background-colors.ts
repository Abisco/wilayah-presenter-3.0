export const defaultOutputBackgroundColor = '#000000'

export interface PresenterBackgroundColorPreset {
  id: string
  title: string
  meta: string
  color: string | null
}

export const presenterBackgroundColorPresets: readonly PresenterBackgroundColorPreset[] =
  [
    {
      id: 'style',
      title: 'Style background',
      meta: 'Pattern',
      color: null,
    },
    {
      id: 'chroma-green',
      title: 'Chroma green',
      meta: 'Key',
      color: '#00ff00',
    },
    {
      id: 'black',
      title: 'Black',
      meta: 'Default',
      color: defaultOutputBackgroundColor,
    },
    {
      id: 'white',
      title: 'White',
      meta: 'Solid',
      color: '#ffffff',
    },
    {
      id: 'default-dark',
      title: 'Default dark',
      meta: 'Wilayah',
      color: '#101418',
    },
  ]

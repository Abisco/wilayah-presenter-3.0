export const themeTokens = {
  color: {
    ink: '#101418',
    paper: '#f7f5ef',
    surface: '#ffffff',
    line: '#d7d0c4',
    saffron: '#c7912f',
    green: '#215846',
    blue: '#255a76',
    red: '#8f2b2b',
  },
  radius: {
    compact: '6px',
    panel: '8px',
  },
  font: {
    interface:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    arabic: '"Noto Naskh Arabic", "Scheherazade New", serif',
  },
} as const

export type ThemeTokens = typeof themeTokens

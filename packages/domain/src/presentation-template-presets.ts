import type {
  BackgroundAsset,
  BackgroundAssetCatalog,
  DisplayTemplateCatalog,
  DisplayTemplateFamily,
  DisplayTemplateVariant,
  ThemePreset,
} from './presentation-templates'
import type { ContentTag, OutputLookKind } from './index'

export const builtInTemplateTags = {
  quran: createTemplateTag('quran', 'Quran', 'ritual'),
  yasin: createTemplateTag('surah-yasin', 'Surah Yasin', 'topic'),
  duaZiyarat: createTemplateTag('dua-ziyarat', 'Dua / Ziyarat', 'ritual'),
  karbalaAshura: createTemplateTag('karbala-ashura', 'Karbala / Ashura', 'event'),
  fatimiyyah: createTemplateTag('fatimiyyah', 'Fatimiyyah', 'occasion'),
  eid: createTemplateTag('eid', 'Eid / Celebration', 'occasion'),
  neutralMajlis: createTemplateTag('neutral-majlis', 'Neutral majlis', 'topic'),
  alert: createTemplateTag('alert', 'Alert / Announcement', 'topic'),
} as const

export const builtInBackgroundAssets: readonly BackgroundAsset[] = [
  {
    id: 'background:example:quran-geometric',
    title: 'Example Quran Geometric',
    kind: 'pattern',
    storage: 'local-example',
    src: '/backgrounds/examples/quran-geometric.svg',
    tags: [builtInTemplateTags.quran, builtInTemplateTags.neutralMajlis],
    source: {
      label: 'Generated placeholder asset',
      license: 'Local example; replace before production asset review',
    },
    recommendedOverlay: 'gradient',
  },
  {
    id: 'background:example:yasin-night',
    title: 'Example Yasin Night',
    kind: 'artwork',
    storage: 'local-example',
    src: '/backgrounds/examples/yasin-night.svg',
    tags: [builtInTemplateTags.quran, builtInTemplateTags.yasin],
    source: {
      label: 'Generated placeholder asset',
      license: 'Local example; replace before production asset review',
    },
    recommendedOverlay: 'dark',
  },
  {
    id: 'background:example:ashura-dome',
    title: 'Example Ashura Dome',
    kind: 'artwork',
    storage: 'local-example',
    src: '/backgrounds/examples/ashura-dome.svg',
    tags: [builtInTemplateTags.duaZiyarat, builtInTemplateTags.karbalaAshura],
    source: {
      label: 'Generated placeholder asset',
      license: 'Local example; replace before production asset review',
    },
    recommendedOverlay: 'dark',
  },
  {
    id: 'background:example:dua-soft',
    title: 'Example Dua Soft Pattern',
    kind: 'pattern',
    storage: 'local-example',
    src: '/backgrounds/examples/dua-soft.svg',
    tags: [builtInTemplateTags.duaZiyarat, builtInTemplateTags.neutralMajlis],
    source: {
      label: 'Generated placeholder asset',
      license: 'Local example; replace before production asset review',
    },
    recommendedOverlay: 'solid-panel',
  },
  {
    id: 'background:example:alert-simple',
    title: 'Example Alert Simple',
    kind: 'texture',
    storage: 'local-example',
    src: '/backgrounds/examples/alert-simple.svg',
    tags: [builtInTemplateTags.alert],
    source: {
      label: 'Generated placeholder asset',
      license: 'Local example; replace before production asset review',
    },
    recommendedOverlay: 'light',
  },
]

export const builtInThemePresets: readonly ThemePreset[] = [
  {
    id: 'theme:neutral-readable',
    title: 'Neutral Readable',
    palette: {
      background: '#0f1417',
      surface: 'rgba(0, 0, 0, 0.72)',
      primaryText: '#f7f1df',
      translationText: '#f6e7bc',
      transliterationText: '#e8d9ab',
      instructionText: '#f7c766',
      metadataText: 'rgba(255, 255, 255, 0.68)',
      accent: '#d7b765',
    },
    background: {
      style: 'gradient',
      cssValue: 'linear-gradient(160deg, #101418 0%, #19313d 55%, #173a33 100%)',
      overlay: 'gradient',
    },
    tags: [builtInTemplateTags.neutralMajlis],
  },
  {
    id: 'theme:quran-calm',
    title: 'Quran Calm',
    palette: {
      background: '#0b1518',
      surface: 'rgba(0, 0, 0, 0.78)',
      primaryText: '#fff7dc',
      translationText: '#f6e7bc',
      metadataText: 'rgba(255, 255, 255, 0.72)',
      accent: '#d7b765',
    },
    background: {
      style: 'image',
      cssValue: 'linear-gradient(160deg, rgba(11, 21, 24, 0.96), rgba(23, 54, 49, 0.72))',
      assetId: 'background:example:quran-geometric',
      overlay: 'gradient',
    },
    tags: [builtInTemplateTags.quran, builtInTemplateTags.neutralMajlis],
  },
  {
    id: 'theme:yasin-night',
    title: 'Yasin Night',
    palette: {
      background: '#091114',
      surface: 'rgba(0, 0, 0, 0.76)',
      primaryText: '#fff2c6',
      translationText: '#f9e6aa',
      metadataText: 'rgba(255, 255, 255, 0.7)',
      accent: '#c8a64f',
    },
    background: {
      style: 'image',
      cssValue: 'linear-gradient(180deg, rgba(7, 14, 18, 0.98), rgba(5, 9, 11, 0.86))',
      assetId: 'background:example:yasin-night',
      overlay: 'dark',
    },
    tags: [builtInTemplateTags.quran, builtInTemplateTags.yasin],
  },
  {
    id: 'theme:ashura-karbala',
    title: 'Ashura Karbala',
    palette: {
      background: '#120b08',
      surface: 'rgba(0, 0, 0, 0.78)',
      primaryText: '#ffe8b0',
      translationText: '#f7ddb0',
      transliterationText: '#ecd6b3',
      instructionText: '#f4b64d',
      metadataText: 'rgba(255, 255, 255, 0.68)',
      accent: '#b33a2d',
    },
    background: {
      style: 'image',
      cssValue: 'linear-gradient(160deg, rgba(17, 8, 5, 0.98), rgba(73, 29, 20, 0.72))',
      assetId: 'background:example:ashura-dome',
      overlay: 'dark',
    },
    tags: [builtInTemplateTags.duaZiyarat, builtInTemplateTags.karbalaAshura],
  },
  {
    id: 'theme:alert-clean',
    title: 'Alert Clean',
    palette: {
      background: '#f7efe1',
      surface: 'rgba(251, 237, 213, 0.95)',
      primaryText: '#171a1c',
      translationText: '#171a1c',
      metadataText: '#59616a',
      accent: '#d95d39',
    },
    background: {
      style: 'image',
      cssValue: 'linear-gradient(135deg, #fff8ea 0%, #f6dfbd 100%)',
      assetId: 'background:example:alert-simple',
      overlay: 'light',
    },
    tags: [builtInTemplateTags.alert],
  },
]

export const builtInBackgroundAssetCatalog: BackgroundAssetCatalog = {
  assets: builtInBackgroundAssets,
  recommendationRules: [
    {
      id: 'background-rule:work:quran-36',
      target: { type: 'work', workId: 'quran:36' },
      assetId: 'background:example:yasin-night',
    },
    {
      id: 'background-rule:work:ziyarat-ashura',
      target: { type: 'work', workId: 'ziyarat:ashura' },
      assetId: 'background:example:ashura-dome',
    },
    {
      id: 'background-rule:source:quran',
      target: { type: 'source_kind', sourceKind: 'quran' },
      assetId: 'background:example:quran-geometric',
    },
    {
      id: 'background-rule:kind:dua',
      target: { type: 'content_kind', kind: 'dua' },
      assetId: 'background:example:dua-soft',
    },
    {
      id: 'background-rule:kind:ziyarat',
      target: { type: 'content_kind', kind: 'ziyarat' },
      assetId: 'background:example:dua-soft',
    },
    {
      id: 'background-rule:kind:announcement',
      target: { type: 'content_kind', kind: 'announcement' },
      assetId: 'background:example:alert-simple',
    },
    {
      id: 'background-rule:tag:karbala-ashura',
      target: { type: 'tag', tagId: builtInTemplateTags.karbalaAshura.id },
      assetId: 'background:example:ashura-dome',
    },
    {
      id: 'background-rule:tag:neutral-majlis',
      target: { type: 'tag', tagId: builtInTemplateTags.neutralMajlis.id },
      assetId: 'background:example:quran-geometric',
    },
    {
      id: 'background-rule:global',
      target: { type: 'global' },
      assetId: 'background:example:quran-geometric',
    },
  ],
}

const outputLooks: readonly OutputLookKind[] = [
  'full',
  'presenter-left',
  'lower-third',
  'lower-third-left',
  'transparent-key',
  'alert-banner',
]

export const builtInDisplayTemplateFamilies: readonly DisplayTemplateFamily[] = [
  createFamily({
    id: 'template-family:neutral-readable',
    title: 'General Purpose',
    description: 'Safe default when a playlist mixes Quran, dua, hadith, or custom text.',
    purposeLabel: 'Use for: mixed playlists',
    themeId: 'theme:neutral-readable',
    tags: [builtInTemplateTags.neutralMajlis],
  }),
  createFamily({
    id: 'template-family:quran-calm',
    title: 'Quran Standard',
    description: 'Default Quran verse style with stable metadata and high contrast.',
    purposeLabel: 'Use for: Quran verses',
    themeId: 'theme:quran-calm',
    tags: [builtInTemplateTags.quran, builtInTemplateTags.neutralMajlis],
  }),
  createFamily({
    id: 'template-family:yasin-night',
    title: 'Surah Yasin',
    description: 'Surah Yasin-specific style using the Yasin background.',
    purposeLabel: 'Default for: Surah Yasin',
    themeId: 'theme:yasin-night',
    tags: [builtInTemplateTags.quran, builtInTemplateTags.yasin],
  }),
  createFamily({
    id: 'template-family:dua-ziyarat-soft',
    title: 'Dua / Ziyarat Standard',
    description:
      'Default dua and ziyarat style with room for transliteration and instructions.',
    purposeLabel: 'Use for: duas and ziyaraat',
    themeId: 'theme:quran-calm',
    tags: [builtInTemplateTags.duaZiyarat, builtInTemplateTags.neutralMajlis],
  }),
  createFamily({
    id: 'template-family:ziyarat-ashura-karbala',
    title: 'Ziyarat Ashura',
    description: 'Ziyarat Ashura-specific style using the Karbala and Ashura background.',
    purposeLabel: 'Default for: Ziyarat Ashura',
    themeId: 'theme:ashura-karbala',
    tags: [builtInTemplateTags.duaZiyarat, builtInTemplateTags.karbalaAshura],
  }),
  createFamily({
    id: 'template-family:announcement-alert',
    title: 'Announcement',
    description: 'High-contrast style for parking, room, and quick announcements.',
    purposeLabel: 'Use for: announcements',
    themeId: 'theme:alert-clean',
    tags: [builtInTemplateTags.alert],
  }),
]

export const builtInDisplayTemplateCatalog: DisplayTemplateCatalog = {
  families: builtInDisplayTemplateFamilies,
  defaultRules: [
    {
      id: 'default-template:work:quran-36',
      target: { type: 'work', workId: 'quran:36' },
      selection: { familyId: 'template-family:yasin-night' },
    },
    {
      id: 'default-template:work:ziyarat-ashura',
      target: { type: 'work', workId: 'ziyarat:ashura' },
      selection: { familyId: 'template-family:ziyarat-ashura-karbala' },
    },
    {
      id: 'default-template:source:quran',
      target: { type: 'source_kind', sourceKind: 'quran' },
      selection: { familyId: 'template-family:quran-calm' },
    },
    {
      id: 'default-template:kind:dua',
      target: { type: 'content_kind', kind: 'dua' },
      selection: { familyId: 'template-family:dua-ziyarat-soft' },
    },
    {
      id: 'default-template:kind:ziyarat',
      target: { type: 'content_kind', kind: 'ziyarat' },
      selection: { familyId: 'template-family:dua-ziyarat-soft' },
    },
    {
      id: 'default-template:kind:announcement',
      target: { type: 'content_kind', kind: 'announcement' },
      selection: { familyId: 'template-family:announcement-alert' },
    },
    {
      id: 'default-template:kind:custom-text',
      target: { type: 'content_kind', kind: 'custom_text' },
      selection: { familyId: 'template-family:announcement-alert' },
    },
    {
      id: 'default-template:global',
      target: { type: 'global' },
      selection: { familyId: 'template-family:neutral-readable' },
    },
  ],
}

function createTemplateTag(
  id: string,
  label: string,
  category: ContentTag['category'],
): ContentTag {
  return {
    id: `template-tag:${id}`,
    label,
    category,
  }
}

function createFamily(input: {
  id: string
  title: string
  description: string
  purposeLabel: string
  themeId: string
  tags: readonly ContentTag[]
}): DisplayTemplateFamily {
  return {
    id: input.id,
    title: input.title,
    description: input.description,
    themeId: input.themeId,
    tags: input.tags,
    appliesTo: [{ type: 'global' }],
    variants: outputLooks.map((outputLook) =>
      createVariant({
        familyId: input.id,
        outputLook,
        themeId: input.themeId,
      }),
    ),
    purposeLabel: input.purposeLabel,
  }
}

function createVariant(input: {
  familyId: string
  outputLook: OutputLookKind
  themeId: string
}): DisplayTemplateVariant {
  const theme = builtInThemePresets.find((candidate) => candidate.id === input.themeId)
  const palette = theme?.palette
  const accent = palette?.accent ?? '#f7c766'

  return {
    id: `${input.familyId}:${input.outputLook}`,
    familyId: input.familyId,
    outputLook: input.outputLook,
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    citationMode:
      input.outputLook === 'transparent-key' || input.outputLook === 'alert-banner'
        ? 'hidden'
        : 'compact',
    layerStyles: {
      source: { color: palette?.primaryText ?? '#ffffff', fontScale: 1 },
      primary: { color: palette?.primaryText ?? '#fff7dc', fontScale: 1 },
      translation: { color: palette?.translationText ?? '#f6e7bc', fontScale: 1 },
      transliteration: {
        color: palette?.transliterationText ?? '#ead9ad',
        fontScale: 0.78,
      },
      chorus: { color: palette?.primaryText ?? '#fff7dc', fontScale: 1.08 },
      instruction: {
        color: palette?.instructionText ?? accent,
        backgroundColor: createTransparentColor(accent, 0.14),
      },
      metadata: {
        color: palette?.metadataText ?? 'rgba(255, 255, 255, 0.68)',
        fontScale: 0.72,
      },
      announcement: {
        color: palette?.primaryText ?? '#171a1c',
        fontScale: 1.16,
      },
    },
  }
}

function createTransparentColor(color: string, alpha: number): string {
  if (!color.startsWith('#') || color.length !== 7) {
    return `rgba(247, 199, 102, ${alpha})`
  }

  const red = Number.parseInt(color.slice(1, 3), 16)
  const green = Number.parseInt(color.slice(3, 5), 16)
  const blue = Number.parseInt(color.slice(5, 7), 16)

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

import { createCorpusId } from '@wilayah/domain'
import type { CorpusSource, CorpusTag } from '@wilayah/domain'
import { createDuasOrgV2CorpusItems } from '@wilayah/importers'
import type { DuasOrgV2Data } from '@wilayah/importers'

import { duasOrgDuaAhadSourceData } from './dua-ahad-source-data'
import { duasOrgDuaJawshanKabeerSourceData } from './dua-jawshan-kabeer-source-data'
import { duasOrgDuaKumaylSourceData } from './dua-kumayl-source-data'
import { duasOrgDuaMujeerSourceData } from './dua-mujeer-source-data'
import { duasOrgDuaNudbahSourceData } from './dua-nudbah-source-data'
import { duasOrgDuaTawassulSourceData } from './dua-tawassul-source-data'
import { duasOrgTwelfthImamDuaSourceData } from './twelfth-imam-dua-source-data'
import { duasOrgZiyaratAalEYasinSourceData } from './ziyarat-aal-e-yasin-source-data'
import { duasOrgZiyaratJamiaKabeeraSourceData } from './ziyarat-jamia-kabeera-source-data'

export const duasOrgLicenseNotice = 'No Copyright - Extend credit if using the content'

interface DuasOrgWorkConfig {
  data: DuasOrgV2Data
  workId: string
  workKind: 'dua' | 'ziyarat'
  title: string
  citationLabel: string
  sourceUrl: string
  dataUrl?: string
  subtitle?: string
  tagLabels: readonly {
    label: string
    category: CorpusTag['category']
    slug: string
  }[]
}

const duaKumaylConfig = createDuasOrgWorkConfig({
  data: duasOrgDuaKumaylSourceData,
  workId: 'dua:kumayl',
  workKind: 'dua',
  title: 'Dua Kumayl',
  subtitle: 'Supplication taught by Imam Ali (as) to Kumayl ibn Ziyad',
  citationLabel: 'Dua Kumayl, Duas.org',
  sourceUrl: 'https://www.duas.org/dua-kumayl.html',
  dataUrl: 'https://www.duas.org/data_v2/dua-kumayl.json',
  tagLabels: [
    { label: 'Dua', category: 'ritual', slug: 'dua' },
    { label: 'Thursday night', category: 'occasion', slug: 'thursday-night' },
    { label: 'Imam Ali', category: 'person', slug: 'imam-ali' },
  ],
})

const duasOrgWorkConfigs = [
  duaKumaylConfig,
  createDuasOrgWorkConfig({
    data: duasOrgDuaTawassulSourceData,
    workId: 'dua:tawassul',
    workKind: 'dua',
    title: 'Dua Tawassul',
    subtitle: 'Supplication of seeking intercession',
    citationLabel: 'Dua Tawassul, Duas.org',
    sourceUrl: 'https://www.duas.org/tawassul.htm',
    tagLabels: [
      { label: 'Dua', category: 'ritual', slug: 'dua' },
      { label: 'Tawassul', category: 'topic', slug: 'tawassul' },
    ],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgDuaJawshanKabeerSourceData,
    workId: 'dua:jawshan-kabeer',
    workKind: 'dua',
    title: 'Dua Jawshan al-Kabeer',
    citationLabel: 'Dua Jawshan Kabeer, Duas.org',
    sourceUrl: 'https://www.duas.org/dua-jawshan-kabeer.html',
    dataUrl: 'https://www.duas.org/data_v2/dua-jawshan-kabeer.json',
    tagLabels: [{ label: 'Dua', category: 'ritual', slug: 'dua' }],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgDuaNudbahSourceData,
    workId: 'dua:nudba',
    workKind: 'dua',
    title: 'Dua al-Nudba',
    citationLabel: 'Dua Nudba, Duas.org',
    sourceUrl: 'https://www.duas.org/dua-nudbah.html',
    dataUrl: 'https://www.duas.org/data_v2/dua-nudbah.json',
    tagLabels: [{ label: 'Dua', category: 'ritual', slug: 'dua' }],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgZiyaratJamiaKabeeraSourceData,
    workId: 'ziyarat:jamiah-kabeera',
    workKind: 'ziyarat',
    title: 'Ziyarat Jamiah Kabeera',
    citationLabel: 'Ziyarat Jamia Kabeera, Duas.org',
    sourceUrl: 'https://www.duas.org/ziyarat-jamia-kabeera.html',
    dataUrl: 'https://www.duas.org/data_v2/ziyarat-jamia-kabeera.json',
    tagLabels: [{ label: 'Ziyarat', category: 'ritual', slug: 'ziyarat' }],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgDuaMujeerSourceData,
    workId: 'dua:mujeer',
    workKind: 'dua',
    title: 'Dua Mujeer',
    citationLabel: 'Dua Mujeer, Duas.org',
    sourceUrl: 'https://www.duas.org/dua-mujeer.html',
    dataUrl: 'https://www.duas.org/data_v2/dua-mujeer.json',
    tagLabels: [{ label: 'Dua', category: 'ritual', slug: 'dua' }],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgTwelfthImamDuaSourceData,
    workId: 'dua:twelfth-imam',
    workKind: 'dua',
    title: '12th Imam Dua',
    subtitle: 'Allahumma kun li-waliyyika al-Hujjah ibn al-Hasan',
    citationLabel: 'Allahumma Kunle - Imam Zaman (ajtfs) Dua, Duas.org',
    sourceUrl: 'https://www.duas.org/Allahumma.htm',
    tagLabels: [
      { label: 'Dua', category: 'ritual', slug: 'dua' },
      { label: 'Imam Mahdi', category: 'person', slug: 'imam-mahdi' },
    ],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgZiyaratAalEYasinSourceData,
    workId: 'ziyarat:aal-e-yasin',
    workKind: 'ziyarat',
    title: 'Ziyarat Ale Yasin',
    subtitle: 'Imam Mahdi (ajtfs)',
    citationLabel: 'Ziyarat Aal e Yasin, Duas.org',
    sourceUrl: 'https://www.duas.org/ziyarat-aal-e-yasin.html',
    dataUrl: 'https://www.duas.org/data_v2/ziyarat-aal-e-yasin.json',
    tagLabels: [
      { label: 'Ziyarat', category: 'ritual', slug: 'ziyarat' },
      { label: 'Imam Mahdi', category: 'person', slug: 'imam-mahdi' },
    ],
  }),
  createDuasOrgWorkConfig({
    data: duasOrgDuaAhadSourceData,
    workId: 'dua:ahad',
    workKind: 'dua',
    title: 'Dua Ahad',
    citationLabel: 'Dua Ahad, Duas.org',
    sourceUrl: 'https://www.duas.org/dua-ahad.html',
    dataUrl: 'https://www.duas.org/data_v2/dua-ahad.json',
    tagLabels: [
      { label: 'Dua', category: 'ritual', slug: 'dua' },
      { label: 'Imam Mahdi', category: 'person', slug: 'imam-mahdi' },
    ],
  }),
] as const

export const duasOrgKumaylSource: CorpusSource = createDuasOrgSource(duaKumaylConfig)

export function createDuaKumaylFixtures() {
  return createDuasOrgWorkFixtures(duaKumaylConfig)
}

export function createDuaTawassulFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:tawassul'))
}

export function createDuaJawshanKabeerFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:jawshan-kabeer'))
}

export function createDuaNudbaFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:nudba'))
}

export function createZiyaratJamiahKabeeraFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('ziyarat:jamiah-kabeera'))
}

export function createDuaMujeerFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:mujeer'))
}

export function createTwelfthImamDuaFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:twelfth-imam'))
}

export function createZiyaratAleYasinFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('ziyarat:aal-e-yasin'))
}

export function createDuaAhadFixtures() {
  return createDuasOrgWorkFixtures(getDuasOrgWorkConfig('dua:ahad'))
}

export function createReviewedDuaZiyaratFixtures() {
  return duasOrgWorkConfigs.flatMap((config) => createDuasOrgWorkFixtures(config))
}

function createDuasOrgWorkFixtures(config: DuasOrgWorkConfig) {
  return createDuasOrgV2CorpusItems({
    data: config.data,
    workId: config.workId,
    workKind: config.workKind,
    title: config.title,
    ...(config.subtitle ? { subtitle: config.subtitle } : {}),
    source: createDuasOrgSource(config),
    tags: createDuasOrgTags(config),
  })
}

function createDuasOrgWorkConfig(config: DuasOrgWorkConfig): DuasOrgWorkConfig {
  return config
}

function getDuasOrgWorkConfig(workId: string): DuasOrgWorkConfig {
  const config = duasOrgWorkConfigs.find((candidate) => candidate.workId === workId)

  if (!config) {
    throw new Error(`Unknown Duas.org work fixture: ${workId}`)
  }

  return config
}

function createDuasOrgSource(config: DuasOrgWorkConfig): CorpusSource {
  return {
    sourceKind: 'duas_org',
    name: 'Duas.org',
    citationLabel: config.citationLabel,
    url: config.sourceUrl,
    importedAt: '2026-06-26T00:00:00.000Z',
    license: duasOrgLicenseNotice,
    provenanceNote: [
      `Recitation segments imported from ${config.dataUrl ?? config.sourceUrl}.`,
      'Source usage notice verified from Duas.org v2 footer and legacy About page.',
    ].join(' '),
    translator: 'Duas.org unattributed English translation',
    usage: 'review_required',
  }
}

function createDuasOrgTags(config: DuasOrgWorkConfig): readonly CorpusTag[] {
  const workId = createCorpusId(config.workId)

  return config.tagLabels.map((tag) => ({
    id: createCorpusId(workId, 'tag', tag.slug),
    label: tag.label,
    category: tag.category,
  }))
}

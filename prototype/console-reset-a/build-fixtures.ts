import { writeFileSync } from 'node:fs'

import { deckValidationSamples } from '../../apps/web/src/areas/deck-builder/services/deck-samples'
import { alKafiKnowledgeChapterHadiths } from '../../packages/data/src/corpus/fixtures/al-kafi-source-data'
import { duasOrgDuaKumaylSourceData } from '../../packages/data/src/corpus/fixtures/dua-kumayl-source-data'
import { duasOrgDuaNudbahSourceData } from '../../packages/data/src/corpus/fixtures/dua-nudbah-source-data'
import { duasOrgDuaTawassulSourceData } from '../../packages/data/src/corpus/fixtures/dua-tawassul-source-data'
import { ziyaratAshuraSegments } from '../../packages/data/src/corpus/fixtures/ziyarat-ashura-source-data'
import { duasOrgZiyaratAalEYasinSourceData } from '../../packages/data/src/corpus/fixtures/ziyarat-aal-e-yasin-source-data'
import { duasOrgZiyaratJamiaKabeeraSourceData } from '../../packages/data/src/corpus/fixtures/ziyarat-jamia-kabeera-source-data'

interface DuaSource {
  duas: readonly { segments?: readonly { arabic: string; translation: string }[] }[]
}

const fromDuasOrg = (
  id: string,
  title: string,
  arabicTitle: string,
  source: DuaSource,
) => ({
  id,
  title,
  arabicTitle,
  lines: (source.duas[0]?.segments ?? []).map((s) => ({
    arabic: s.arabic,
    english: s.translation,
  })),
})

const duas = [
  fromDuasOrg('kumayl', 'Dua Kumayl', 'دعاء كميل', duasOrgDuaKumaylSourceData),
  {
    id: 'ashura',
    title: 'Ziyarat Ashura',
    arabicTitle: 'زيارة عاشوراء',
    lines: ziyaratAshuraSegments.map((s) =>
      s.type === 'instruction'
        ? { arabic: '', english: s.text, instruction: true }
        : { arabic: s.arabic, english: s.translation },
    ),
  },
  fromDuasOrg(
    'nudbah',
    'Dua Nudbah',
    'دعاء الندبة',
    duasOrgDuaNudbahSourceData as DuaSource,
  ),
  fromDuasOrg('tawassul', 'Dua Tawassul', 'دعاء التوسل', duasOrgDuaTawassulSourceData),
  fromDuasOrg(
    'aal-yasin',
    'Ziyarat Aal Yasin',
    'زيارة آل ياسين',
    duasOrgZiyaratAalEYasinSourceData,
  ),
  fromDuasOrg(
    'jamia',
    'Ziyarat Jamia Kabeera',
    'الزيارة الجامعة الكبيرة',
    duasOrgZiyaratJamiaKabeeraSourceData,
  ),
]

const hadiths = alKafiKnowledgeChapterHadiths.map((h) => ({
  n: h.number,
  arabic: h.arabic,
  english: h.english,
}))

// Recitation sets come from the app's own validation samples, so the 'Ya Hussain' chorus set is real fixture text.
function parseSet(raw: string) {
  const blocks = raw.split(/\n---\n?/)
  const seen = new Map<string, { original: string; translation: string }[]>()
  const slides: { label: string; english: string }[] = []

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const labelIndex = lines.findIndex((l) => /^\[.+\]$/.test(l))

    if (labelIndex < 0) continue

    const label = lines[labelIndex]!.slice(1, -1)
    const body = lines.slice(labelIndex + 1)
    const pairs: { original: string; translation: string }[] = []

    for (const line of body) {
      if (line.startsWith('Translation:')) {
        const last = pairs[pairs.length - 1]
        if (last) last.translation = line.slice('Translation:'.length).trim()
      } else if (!line.startsWith('Transliteration:')) {
        pairs.push({ original: line, translation: '' })
      }
    }

    const resolved = pairs.length > 0 ? pairs : (seen.get(label) ?? [])
    seen.set(label, resolved)
    resolved.forEach((pair, index) =>
      slides.push({
        label: resolved.length > 1 ? `${label} · ${index + 1}` : label,
        english: pair.translation
          ? `${pair.original}\n${pair.translation}`
          : pair.original,
      }),
    )
  }

  return slides
}

const sets = deckValidationSamples.map((sample) => ({
  id: sample.id.replace('sample:', ''),
  title: sample.title.replace(' validation sample', ''),
  slides: parseSet(sample.rawText),
}))

const header = `export interface RawLine { arabic: string; english: string; instruction?: boolean }
export interface RawDua { id: string; title: string; arabicTitle: string; lines: RawLine[] }
export interface RawHadith { n: number; arabic: string; english: string }
export interface RawSet { id: string; title: string; slides: { label: string; english: string }[] }
export interface RawCorpus { duas: RawDua[]; hadiths: RawHadith[]; sets: RawSet[] }
`
const out = `${header}export const rawCorpus: RawCorpus = ${JSON.stringify({ duas, hadiths, sets })}\n`
writeFileSync('apps/web/src/areas/prototype-console/d/corpus-data.generated.ts', out)
console.log('duas', duas.map((d) => `${d.id}:${d.lines.length}`).join(' '))
console.log(
  'hadiths',
  hadiths.length,
  'sets',
  sets.map((s) => `${s.id}:${s.slides.length}`).join(' '),
)
console.log('bytes', out.length)

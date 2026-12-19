import { readFileSync, writeFileSync } from 'node:fs'

import { alKafiKnowledgeChapterHadiths } from '../../packages/data/src/corpus/fixtures/al-kafi-source-data'
import { duasOrgDuaKumaylSourceData } from '../../packages/data/src/corpus/fixtures/dua-kumayl-source-data'
import { ziyaratAshuraSegments } from '../../packages/data/src/corpus/fixtures/ziyarat-ashura-source-data'

interface Chapter {
  number: number
  nameArabic: string
  nameTransliteration: string
  nameEnglish: string
  totalVerses: number
}
interface Verse {
  verseKey: string
  surahNumber: number
  ayahNumber: number
  arabicText: string
  qaraiText: string
}

const quran = JSON.parse(
  readFileSync('apps/web/public/data/quran-full-data.json', 'utf8'),
) as { chapters: Chapter[]; verses: Verse[] }

const surahNumbers = [1, 2, 36, 55, 97, 103, 108, 112, 113, 114]

const surahs = surahNumbers.map((number) => {
  const chapter = quran.chapters.find((c) => c.number === number)!
  return {
    number,
    name: chapter.nameTransliteration,
    english: chapter.nameEnglish,
    arabicName: chapter.nameArabic,
    verses: quran.verses
      .filter((v) => v.surahNumber === number)
      .map((v) => ({ n: v.ayahNumber, arabic: v.arabicText, english: v.qaraiText })),
  }
})

const hadiths = alKafiKnowledgeChapterHadiths.slice(0, 8).map((h) => ({
  n: h.number,
  arabic: h.arabic,
  english: h.english,
}))

const kumayl = duasOrgDuaKumaylSourceData.duas[0].segments
  .slice(0, 24)
  .map((s) => ({ arabic: s.arabic, english: s.translation }))

const ashura = ziyaratAshuraSegments
  .filter((s) => s.type !== 'instruction')
  .slice(0, 24)
  .map((s) => ({ arabic: s.arabic, english: s.translation }))

const header = `export interface Line { arabic: string; english: string }
export interface FixtureVerse extends Line { n: number }
export interface FixtureSurah { number: number; name: string; english: string; arabicName: string; verses: FixtureVerse[] }
export interface Fixture { surahs: FixtureSurah[]; hadiths: FixtureVerse[]; kumayl: Line[]; ashura: Line[] }
`
const out = `${header}export const fixture: Fixture = ${JSON.stringify({ surahs, hadiths, kumayl, ashura })}\n`
writeFileSync('apps/web/src/areas/prototype-console/fixture-data.ts', out)
console.log('surahs', surahs.map((s) => `${s.number}:${s.verses.length}`).join(' '))
console.log('hadiths', hadiths.length, 'kumayl', kumayl.length, 'ashura', ashura.length)

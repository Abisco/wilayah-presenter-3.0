import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDir, '../../..')
const fallbackSourceDir = path.resolve(
  process.env.HOME ?? repoRoot,
  'Code/Personal/wilayah-presenter/prisma/quranFiles',
)
const sourceDir = path.resolve(
  process.argv[2] ?? process.env.WILAYAH_QURAN_SOURCE_DIR ?? fallbackSourceDir,
)
const outputPath = path.resolve(repoRoot, 'apps/web/public/data/quran-full-data.json')

const [chapterInput, arabicInput, qaraiInput] = await Promise.all([
  readJson(path.join(sourceDir, 'quranList.json')),
  readJson(path.join(sourceDir, 'quran-simple-enhanced.json')),
  readJson(path.join(sourceDir, 'en-qarai.json')),
])

const arabicVerses = arabicInput.quran['quran-simple-enhanced']
const chapters = chapterInput.map((chapter) => ({
  number: chapter.id,
  nameArabic: chapter.name,
  nameTransliteration: chapter.transliteration,
  nameEnglish: chapter.translation,
  totalVerses: chapter.total_verses,
}))
const verses = []

for (const chapter of qaraiInput) {
  for (const ayah of chapter.ayahs) {
    const arabicVerse = arabicVerses[String(ayah.number)]

    if (!arabicVerse) {
      throw new Error(`Missing Arabic verse for overall verse ${ayah.number}`)
    }

    verses.push({
      verseKey: `${chapter.number}:${ayah.numberInSurah}`,
      surahNumber: chapter.number,
      ayahNumber: ayah.numberInSurah,
      overallVerseNumber: ayah.number,
      arabicText: stripByteOrderMark(arabicVerse.verse),
      qaraiText: ayah.text,
    })
  }
}

if (chapters.length !== 114) {
  throw new Error(`Expected 114 chapters, found ${chapters.length}`)
}

if (verses.length !== 6236) {
  throw new Error(`Expected 6236 verses, found ${verses.length}`)
}

await mkdir(path.dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify({ chapters, verses })}\n`, 'utf8')

console.log(`Generated ${path.relative(repoRoot, outputPath)}`)

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'))
}

function stripByteOrderMark(value) {
  return value.replace(/^\uFEFF/, '')
}

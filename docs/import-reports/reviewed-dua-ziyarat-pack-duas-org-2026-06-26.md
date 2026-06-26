# Reviewed Dua And Ziyarat Pack Import Review

Corpus import review: Duas.org (`duas_org`)
Imported at: `2026-06-26T00:00:00.000Z`

License notice: `No Copyright - Extend credit if using the content`
Translator metadata: `Duas.org unattributed English translation`
Provenance note: recitation segments imported from the cited Duas.org source
URLs; source usage notice verified from the Duas.org v2 footer and legacy About
page.

## Sources

| Work                   | Source URL                                                | Imported items |
| ---------------------- | --------------------------------------------------------- | -------------- |
| Dua Kumayl             | `https://www.duas.org/data_v2/dua-kumayl.json`            | 249            |
| Dua Tawassul           | `https://www.duas.org/tawassul.htm`                       | 169            |
| Dua Jawshan al-Kabeer  | `https://www.duas.org/data_v2/dua-jawshan-kabeer.json`    | 1299           |
| Dua al-Nudba           | `https://www.duas.org/data_v2/dua-nudbah.json`            | 363            |
| Ziyarat Jamiah Kabeera | `https://www.duas.org/data_v2/ziyarat-jamia-kabeera.json` | 412            |
| Dua Mujeer             | `https://www.duas.org/data_v2/dua-mujeer.json`            | 274            |
| 12th Imam Dua          | `https://www.duas.org/Allahumma.htm`                      | 8              |
| Ziyarat Ale Yasin      | `https://www.duas.org/data_v2/ziyarat-aal-e-yasin.json`   | 77             |
| Dua Ahad               | `https://www.duas.org/data_v2/dua-ahad.json`              | 81             |

## Report

```text
Corpus import review: Duas.org (duas_org)
Imported at: 2026-06-26T00:00:00.000Z
Items: 2932
Works: 9
Passages: 2932
Content kinds: dua=2443, ziyarat=489
Moderation: review_pending=2932
Languages: ar=5763, en=11425
Public import issues: 0
Publishable items: 0
Valid: yes
Errors: none
Warnings: none
```

## Review Notes

- Imported as local `review_pending` corpus content, not `approved_public`.
- Arabic, transliteration, and English translation are sourced from checked-in
  source data files generated from Duas.org source URLs.
- Dua Tawassul and 12th Imam Dua use checked-in legacy HTML-derived source data
  because no Duas.org v2 JSON endpoint was identified for those pages.
- The earlier ambiguous `Dua Faraj` request is not imported. The selected source
  is `https://www.duas.org/Allahumma.htm`, titled `12th Imam Dua` in the corpus.
- No dev database write was performed.

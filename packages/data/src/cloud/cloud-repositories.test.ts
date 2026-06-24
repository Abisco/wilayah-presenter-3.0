import { describe, expect, it } from 'vitest'

import type {
  CloudDisplayTemplatePreferenceRecord,
  CloudPlaylistRecord,
} from './cloud-repositories'

describe('cloud persistence contracts', () => {
  it('models personal playlists across corpus, announcement, and recitation targets', () => {
    const playlist = {
      id: 'playlist:personal:ashura-night',
      userId: 'user-1',
      title: 'Ashura night',
      createdAt: '2026-06-23T00:00:00.000Z',
      updatedAt: '2026-06-23T00:03:00.000Z',
      entries: [
        {
          id: 'entry:001',
          position: 0,
          title: 'Ziyarat Ashura opening',
          target: {
            kind: 'corpus_item',
            contentId: 'ziyarat:ashura:passage:001',
            contentKind: 'ziyarat',
          },
        },
        {
          id: 'entry:002',
          position: 1,
          title: 'Parking notice',
          target: {
            kind: 'saved_announcement',
            contentId: '9f8d7c5d-3a54-46c5-8a22-7aab7d31f47d',
            contentKind: 'announcement',
          },
          outputLookOverride: 'alert-banner',
        },
        {
          id: 'entry:003',
          position: 2,
          title: 'Latmiyyah chorus',
          target: {
            kind: 'saved_recitation_slide',
            contentId: '2753d5c7-9836-4a5e-9ebd-548fb13b8416:slide:01',
            contentKind: 'noha',
          },
        },
      ],
    } satisfies CloudPlaylistRecord

    expect(playlist.entries.map((entry) => entry.target.kind)).toEqual([
      'corpus_item',
      'saved_announcement',
      'saved_recitation_slide',
    ])
    expect(JSON.stringify(playlist)).not.toContain('workspace')
  })

  it('models personal display-template preferences by content kind and corpus work', () => {
    const preference = {
      id: 'display-template-preference:ziyarat-ashura',
      userId: 'user-1',
      contentKind: 'ziyarat',
      corpusWorkId: 'ziyarat:ashura',
      templateFamilyId: 'template-family:ziyarat-ashura-karbala',
      templateVariantId: 'template-variant:ziyarat-ashura-karbala:default',
      createdAt: '2026-06-23T00:00:00.000Z',
      updatedAt: '2026-06-23T00:03:00.000Z',
    } satisfies CloudDisplayTemplatePreferenceRecord

    expect(preference).toMatchObject({
      contentKind: 'ziyarat',
      templateFamilyId: 'template-family:ziyarat-ashura-karbala',
    })
    expect(JSON.stringify(preference)).not.toContain('workspace')
  })
})

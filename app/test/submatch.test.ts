import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rankSubtitles, releaseScore, type SubtitleOption } from '../src/lib/subtitles'
import { pickRemembered } from '../src/lib/seriesMemory'

const VIDEO = 'Show.S01E02.1080p.WEB-DL.DDP5.1.H264-NTb.mkv'
const opt = (key: string, lang: string, label: string, source = 'opensubtitles'): SubtitleOption => ({ key, url: `https://s/${key}`, lang, label, source })

test('releaseScore: same group, source and resolution', () => {
  assert.equal(releaseScore('Show.S01E02.1080p.WEB-DL.H264-NTb.srt', VIDEO), 6)
  assert.equal(releaseScore('Show.S01E02.720p.WEBRip-OTHER.srt', VIDEO), 0)
  assert.equal(releaseScore('Show.S01E02.1080p.WEB.H264-XYZ.srt', VIDEO), 3)
})

test('rankSubtitles: language order first, then the matching release, flagged', () => {
  const ranked = rankSubtitles(
    [opt('a', 'en', 'Show.S01E02.720p.HDTV-LOL.srt'), opt('b', 'nl', 'Show.S01E02.1080p.WEB-DL-NTb.srt'), opt('c', 'en', 'Show.S01E02.1080p.WEB-DL-NTb.srt')],
    ['en', 'nl'],
    VIDEO,
  )
  assert.deepEqual(ranked.map((o) => o.key), ['c', 'a', 'b'])
  assert.equal(ranked[0].releaseMatch, true)
  assert.equal(ranked[1].releaseMatch, undefined)
})

test('pickRemembered: same language and source, else same language', () => {
  const opts = [opt('a', 'en', 'x', 'opensubtitles'), opt('b', 'nl', 'y', 'subdl'), opt('c', 'nl', 'z', 'opensubtitles')]
  assert.equal(pickRemembered(opts, { lang: 'nl', source: 'opensubtitles' })?.key, 'c')
  assert.equal(pickRemembered(opts, { lang: 'nl', source: 'other' })?.key, 'b')
  assert.equal(pickRemembered(opts, null), undefined)
})

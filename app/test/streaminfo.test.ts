import { test } from 'node:test'
import assert from 'node:assert/strict'
import { streamDetails } from '../src/lib/streamInfo'

test('streamDetails reads quality, audio, languages and size', () => {
  const d = streamDetails({
    name: '[RD+] Torrentio\n4k DV | HDR10+',
    title: 'The.Odyssey.2026.2160p.Hybrid.UHD.BluRay.REMUX.DV.HDR10+.HEVC.TrueHD.Atmos.7.1-GRP.mkv\n👤 25 💾 78.4 GB ⚙️ ThePirateBay\n🇬🇧 / 🇷🇺',
  })
  assert.equal(d.resolution, '4K')
  assert.deepEqual(d.hdr, ['Dolby Vision', 'HDR10+'])
  assert.equal(d.source, 'Remux')
  assert.deepEqual(d.audio, ['TrueHD Atmos 7.1'])
  assert.deepEqual(d.languages, ['en', 'ru'])
  assert.equal(d.size, '78.4 GB')
  assert.equal(d.cached, true)
})

test('streamDetails: several audio formats, MULTi, WEB-DL 1080p', () => {
  const d = streamDetails({
    name: '[RD download] Torrentio\n1080p',
    title: 'Movie.2026.MULTi.1080p.WEB-DL.DDP5.1.Atmos.DTS-HD.MA.5.1.H264-X.mkv\n💾 12,3 GB',
  })
  assert.equal(d.resolution, '1080p')
  assert.equal(d.source, 'WEB-DL')
  assert.deepEqual(d.audio, ['DD+ 5.1 Atmos', 'DTS-HD MA 5.1'])
  assert.deepEqual(d.languages, ['multi'])
  assert.equal(d.size, '12.3 GB')
  assert.equal(d.cached, false)
})

test('streamDetails: nothing known stays empty', () => {
  const d = streamDetails({ title: 'video.mkv' })
  assert.equal(d.resolution, undefined)
  assert.deepEqual(d.audio, [])
  assert.deepEqual(d.languages, [])
})

test('ENG subtitles are not a spoken language; a Cyrillic release name means Russian', () => {
  assert.deepEqual(streamDetails({ title: 'Movie.2026.1080p.ITA.ENG.SUBS.mkv' }).languages, ['it'])
  assert.deepEqual(streamDetails({ title: 'Одиссея / The Odyssey (2026) BDRemux 2160p' }).languages, ['ru'])
  assert.deepEqual(streamDetails({ title: 'Movie.2026.ENG.1080p.mkv' }).languages, ['en'])
})

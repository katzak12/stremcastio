import { test } from 'node:test'
import assert from 'node:assert/strict'
import { idFromStremio } from '../src/lib/stream'
test('idFromStremio reads the IMDb id and episode from a Stremio video id', () => {
  assert.deepEqual(idFromStremio('tt0944947:2:5'), { imdbId: 'tt0944947', season: 2, episode: 5 })
  assert.deepEqual(idFromStremio('tt1375666'), { imdbId: 'tt1375666' })
  assert.deepEqual(idFromStremio(null), {})
  assert.deepEqual(idFromStremio('kitsu:1'), {})
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { osHashFromChunks } from '../src/lib/osHash'

test('osHashFromChunks matches the reference OpenSubtitles algorithm', () => {
  const data = new Uint8Array(readFileSync(new URL('./fixtures/oshash.bin', import.meta.url)))
  const hash = osHashFromChunks(data.length, data.subarray(0, 65536), data.subarray(data.length - 65536))
  assert.equal(hash, '787525062a91b346')
})

// The OpenSubtitles "moviehash": file size + the sum of the first and last 64 KB read as little-endian 64-bit
// words, modulo 2^64. Subtitles indexed under the same hash were made for exactly this file, so they're in sync.
// We only need two small byte ranges of the stream, not the whole file.

const CHUNK = 65536
const MASK = (1n << 64n) - 1n

function sumChunk(bytes: Uint8Array): bigint {
  let sum = 0n
  for (let i = 0; i + 8 <= bytes.length; i += 8) {
    const lo = BigInt((bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)) >>> 0)
    const hi = BigInt((bytes[i + 4] | (bytes[i + 5] << 8) | (bytes[i + 6] << 16) | (bytes[i + 7] << 24)) >>> 0)
    sum = (sum + ((hi << 32n) | lo)) & MASK
  }
  return sum
}

export function osHashFromChunks(size: number, head: Uint8Array, tail: Uint8Array): string {
  const h = (BigInt(size) + sumChunk(head) + sumChunk(tail)) & MASK
  return h.toString(16).padStart(16, '0')
}

async function range(url: string, start: number, end: number): Promise<{ bytes: Uint8Array; total: number | null }> {
  const res = await fetch(url, { headers: { Range: `bytes=${start}-${end}` } })
  if (res.status !== 206) throw new Error(`range ${res.status}`)
  const total = Number(/\/(\d+)\s*$/.exec(res.headers.get('content-range') ?? '')?.[1] ?? NaN)
  return { bytes: new Uint8Array(await res.arrayBuffer()), total: Number.isFinite(total) ? total : null }
}

/** Hash and size of a remote video, or null when the server doesn't do byte ranges. */
export async function remoteOsHash(url: string, timeoutMs = 10000): Promise<{ hash: string; size: number } | null> {
  const work = (async () => {
    const head = await range(url, 0, CHUNK - 1)
    if (!head.total || head.total < CHUNK * 2) return null
    const tail = await range(url, head.total - CHUNK, head.total - 1)
    return { hash: osHashFromChunks(head.total, head.bytes, tail.bytes), size: head.total }
  })()
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))
  try {
    return await Promise.race([work, timeout])
  } catch {
    return null
  }
}

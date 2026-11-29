// Finding streams the way Stremio does: via a stream add-on (e.g. Torrentio with debrid). Used for the next
// episode and for swapping a stream whose audio the Chromecast can't play for one with Dolby audio.
// Protocol: GET {base}/stream/{movie|series}/{id}.json -> { streams: [{ url, name, title, behaviorHints }] }

import { addonBase, getJson } from './subtitles'

export type AddonStream = {
  url?: string
  infoHash?: string
  name?: string
  title?: string
  description?: string
  behaviorHints?: { filename?: string; bingeGroup?: string; notWebReady?: boolean }
}

import { streamDetails, type StreamDetails } from './streamInfo'

export type StreamCandidate = { url: string; label: string; filename?: string; bingeGroup?: string; details?: StreamDetails }

const DEBRID = /^(https?:\/\/[^/]+)\/resolve\/(realdebrid|premiumize|alldebrid|debridlink|offcloud|torbox|easydebrid|putio)\/([^/]+)\//i

/**
 * A Torrentio-style debrid link ("https://torrentio.strem.fun/resolve/realdebrid/KEY/…") tells us which
 * add-on and debrid account produced it, so we can ask the same add-on for the next episode
 * without the user configuring anything.
 */
export function addonFromStreamUrl(url: string): string | null {
  const m = url.match(DEBRID)
  return m ? `${m[1]}/${m[2].toLowerCase()}=${m[3]}` : null
}

/**
 * Audio the Chromecast can't decode or pass through (DTS family, Dolby TrueHD): usually no sound at all.
 * Returns the codec name for the warning, or null.
 */
export function unsupportedAudio(text: string): string | null {
  const t = text.toLowerCase().replace(/[._]/g, ' ')
  if (/\btrue ?hd\b/.test(t)) return 'Dolby TrueHD'
  if (/\bdts(?:[ -]?(?:hd|x|ma|es))?\b/.test(t)) return 'DTS'
  return null
}

/**
 * Streams that often don't play when cast: full Blu-ray copies (remux), Dolby Vision profile 7 (two-layer, only
 * Blu-ray players handle it) and very large files (bitrate too high for Wi-Fi). Returns a short reason, or null.
 */
export function heavyStream(text: string, runtimeMinutes?: number): string | null {
  const t = text.replace(/[._]/g, ' ')
  const gb = Math.max(0, ...[...text.matchAll(/(\d+(?:[.,]\d+)?)\s*GB\b/gi)].map((m) => Number(m[1].replace(',', '.'))))
  if (/\b(bd|uhd)?\s?remux\b/i.test(t)) return 'Remux'
  if (/\bdv\s?p7\b|\bprofile\s?7\b|\bdovi\s?p7\b/i.test(t)) return 'Dolby Vision P7'
  // With the runtime known, judge by bitrate: a 28 GB episode of an hour is as heavy as a 56 GB film of two hours.
  if (gb > 0 && runtimeMinutes && runtimeMinutes > 0) {
    const mbps = (gb * 8000) / (runtimeMinutes * 60)
    if (mbps > 45) return `${Math.round(mbps)} Mbit/s`
  }
  if (gb > 40) return `${Math.round(gb)} GB`
  return null
}

/** Dolby Digital / Dolby Digital Plus (incl. Atmos over DD+): plays in 5.1 through HDMI. */
export function hasDolbyAudio(text: string): boolean {
  return /\b(ddp?|dd\+|e?-?ac-?3|dolby digital)( ?\d[ .]?\d)?\b/i.test(text.replace(/[._]/g, ' '))
}

const TAGS = /\b(2160p|1080p|720p|480p|4k|hdr10\+?|hdr|dv|dovi|web[- ]?dl|webrip|bluray|remux|hdtv|x264|x265|h ?264|h ?265|hevc|av1|atmos|ddp?5 ?1|aac)\b/gi

function tagsOf(text: string): Set<string> {
  return new Set((text.toLowerCase().replace(/[._]/g, ' ').match(TAGS) ?? []).map((t) => t.replace(/[\s-]/g, '')))
}

/** Release group: "…x264-NTb.mkv" -> "ntb" */
function groupOf(text: string): string | undefined {
  return text.match(/-([a-z0-9]+)(?:\.[a-z0-9]{2,4})?$/i)?.[1]?.toLowerCase()
}

/**
 * Pick the stream most like the one we are watching: same quality/codec tags and release group,
 * preferring ones the debrid service already has cached ("[RD+]") so they start instantly.
 */
export function pickBestStream(
  streams: AddonStream[],
  currentFilename: string,
  opts: { requireSupportedAudio?: boolean; excludeUrl?: string; avoidHeavy?: boolean } = {},
): StreamCandidate | null {
  const wantTags = tagsOf(currentFilename)
  const wantGroup = groupOf(currentFilename)
  let best: StreamCandidate | null = null
  let bestScore = -Infinity
  streams.forEach((s, i) => {
    if (!s.url || !/^https?:\/\//i.test(s.url)) return
    const text = [s.behaviorHints?.filename, s.title, s.description].filter(Boolean).join(' ')
    const name = s.name ?? ''
    if (opts.excludeUrl && s.url === opts.excludeUrl) return
    const audioBad = unsupportedAudio(`${text} ${name}`) != null
    if (audioBad && opts.requireSupportedAudio) return
    const heavy = heavyStream(`${text} ${name}`) != null
    if (heavy && opts.avoidHeavy) return
    let score = -i * 0.5 // add-on order is a decent default
    if (audioBad) score -= 60 // likely silent on the TV
    if (heavy) score -= 50 // full Blu-ray copies often don't play when cast
    if (hasDolbyAudio(`${text} ${name}`)) score += 8
    for (const tag of tagsOf(text + ' ' + name)) if (wantTags.has(tag)) score += 10
    const group = groupOf(s.behaviorHints?.filename ?? (s.title ?? '').split('\n')[0])
    if (wantGroup && group === wantGroup) score += 25
    if (/\+\]|⚡/.test(name) || /\[(rd|pm|ad|dl|oc|tb)\+/i.test(name)) score += 30 // cached on debrid (Torrentio [RD+], Comet/MediaFusion/AIOStreams ⚡)
    if (/download/i.test(name) && !/\+/.test(name)) score -= 40 // not cached: would need downloading first
    if (score > bestScore) {
      bestScore = score
      best = {
        url: s.url,
        label: (s.title ?? s.name ?? '').split('\n')[0],
        filename: s.behaviorHints?.filename,
        bingeGroup: s.behaviorHints?.bingeGroup,
      }
    }
  })
  return best
}

async function fetchStreams(addons: string[], type: 'movie' | 'series', id: string): Promise<AddonStream[]> {
  const bases = [...new Set(addons.map(addonBase).filter(Boolean))]
  const results = await Promise.allSettled(
    bases.map((b) => getJson<{ streams?: AddonStream[] }>(`${b}/stream/${type}/${encodeURIComponent(id)}.json`, 20000)),
  )
  return results.flatMap((r) => (r.status === 'fulfilled' ? (r.value.streams ?? []) : []))
}

export async function findEpisodeStream(opts: {
  addons: string[]
  imdbId: string
  season: number
  episode: number
  currentFilename: string
}): Promise<StreamCandidate | null> {
  const all = await fetchStreams(opts.addons, 'series', `${opts.imdbId}:${opts.season}:${opts.episode}`)
  return pickBestStream(all, opts.currentFilename)
}

/** Same movie/episode, as close as possible to the current one, but with audio the Chromecast can play. */
export async function findPlayableAudioStream(opts: {
  addons: string[]
  type: 'movie' | 'series'
  videoId: string
  currentUrl: string
  currentFilename: string
  /** Also skip remuxes, Dolby Vision P7 and huge files. */
  avoidHeavy?: boolean
}): Promise<StreamCandidate | null> {
  const all = await fetchStreams(opts.addons, opts.type, opts.videoId)
  return pickBestStream(all, opts.currentFilename, { requireSupportedAudio: true, excludeUrl: opts.currentUrl, avoidHeavy: opts.avoidHeavy })
}

/**
 * All streams for a title, best first: cached on debrid first (they start at once), then the add-on's own order
 * (Torrentio sorts by quality). Audio the TV can't play goes down unless Real-Debrid can convert it.
 */
export function rankStreams(streams: AddonStream[], opts: { canFixAudio: boolean }): StreamCandidate[] {
  return streams
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => !!s.url && /^https?:\/\//i.test(s.url))
    .map(({ s, i }) => {
      const text = [s.behaviorHints?.filename, s.title, s.description].filter(Boolean).join(' ')
      const name = s.name ?? ''
      let score = -i
      if (/\+\]/.test(name) || /\[(rd|pm|ad|dl|oc|tb)\+/i.test(name)) score += 1000
      if (/download/i.test(name) && !/\+/.test(name)) score -= 1000
      if (!opts.canFixAudio && unsupportedAudio(`${text} ${name}`)) score -= 500
      if (heavyStream(`${text} ${name}`)) score -= 300 // full Blu-ray copies often don't play when cast
      const lines = (s.title ?? '').split('\n')
      return {
        score,
        c: {
          url: s.url!,
          label: [name.replace(/\s*\n\s*/g, ' '), lines[0]].filter(Boolean).join(' · '),
          filename: s.behaviorHints?.filename ?? lines[0],
          bingeGroup: s.behaviorHints?.bingeGroup,
          details: streamDetails({ name, title: s.title, description: s.description, filename: s.behaviorHints?.filename }),
        } as StreamCandidate,
      }
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c)
}

export async function listStreams(addons: string[], type: 'movie' | 'series', id: string, canFixAudio: boolean): Promise<StreamCandidate[]> {
  return rankStreams(await fetchStreams(addons, type, id), { canFixAudio })
}

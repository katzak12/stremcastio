// What a stream actually is, from the add-on's name/title and the file name: resolution, HDR, source,
// audio formats, spoken languages, size, and whether the debrid service has it ready ([RD+]).
// Used to show readable lines in the stream picker instead of one cut-off file name.

import { normalizeLang } from './languages'

export type StreamDetails = {
  resolution?: string
  hdr: string[]
  source?: string
  audio: string[]
  /** 2-letter language keys, in the order found. 'multi' when the release says MULTi/Dual without details. */
  languages: string[]
  size?: string
  cached: boolean
}

/** Country flag (regional indicator pair) → language key, for the flags Torrentio puts in its titles. */
const FLAG_LANG: Record<string, string> = {
  GB: 'en', US: 'en', AU: 'en', NL: 'nl', BE: 'nl', DE: 'de', AT: 'de', FR: 'fr', ES: 'es', MX: 'es', AR: 'es',
  PT: 'pt', BR: 'pt', IT: 'it', PL: 'pl', TR: 'tr', RU: 'ru', UA: 'uk', SE: 'sv', DK: 'da', NO: 'no', FI: 'fi',
  CZ: 'cs', SK: 'sk', HU: 'hu', RO: 'ro', GR: 'el', IL: 'he', IN: 'hi', ID: 'id', MY: 'ms', JP: 'ja', KR: 'ko',
  CN: 'zh', TW: 'zh', HK: 'zh', TH: 'th', VN: 'vi', BG: 'bg', HR: 'hr', RS: 'sr', SI: 'sl', LT: 'lt', LV: 'lv',
  EE: 'et', SA: 'ar', AE: 'ar', EG: 'ar', IR: 'fa', PH: 'tl',
}

/** Language words in release names ("ITA", "French", "NL") → language key. */
const WORD_LANG: [RegExp, string][] = [
  // "ENG" next to SUB(S) describes the subtitles, not the spoken language.
  [/(?<!sub[ .-]?)\b(eng|english)\b(?![ .-]?(sub|subs|subtitles|srt|sdh)\b)/i, 'en'],
  [/\b(ita|italian|italiano)\b/i, 'it'],
  [/\b(fre|fra|french|vff|vfq|truefrench)\b/i, 'fr'],
  [/\b(ger|german|deutsch)\b/i, 'de'],
  [/\b(spa|spanish|castellano|latino)\b/i, 'es'],
  [/\b(rus|russian)\b/i, 'ru'],
  [/\b(ukr|ukrainian)\b/i, 'uk'],
  [/\b(dutch|nl|nld)\b/i, 'nl'],
  [/\b(por|portuguese|pt-?br)\b/i, 'pt'],
  [/\b(pol|polish|pl)\b/i, 'pl'],
  [/\b(jpn|japanese)\b/i, 'ja'],
  [/\b(kor|korean)\b/i, 'ko'],
  [/\b(hin|hindi)\b/i, 'hi'],
  [/\b(tur|turkish)\b/i, 'tr'],
]

function flagsOf(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/([\u{1F1E6}-\u{1F1FF}])([\u{1F1E6}-\u{1F1FF}])/gu)) {
    const code = String.fromCharCode(m[1].codePointAt(0)! - 0x1f1e6 + 65, m[2].codePointAt(0)! - 0x1f1e6 + 65)
    const lang = FLAG_LANG[code]
    if (lang) out.push(lang)
  }
  return out
}

function audioOf(t: string): string[] {
  const found: { at: number; label: string }[] = []
  const add = (re: RegExp, label: (m: RegExpExecArray) => string) => {
    for (const m of t.matchAll(new RegExp(re.source, 'gi'))) found.push({ at: m.index ?? 0, label: label(m as RegExpExecArray) })
  }
  const ch = (s?: string) => (s ? ` ${s.replace(/[ ._]/, '.')}` : '')
  add(/\btrue ?hd(?:[ .]?(atmos))?(?:[ .]?([257][ .]?[01]))?/, (m) => `TrueHD${m[1] ? ' Atmos' : ''}${ch(m[2])}`)
  add(/\bdts[ .-]?(hd[ .-]?ma|hd|x|es)?(?:[ .]?([257][ .]?[01]))?/, (m) => `DTS${m[1] ? `-${m[1].toUpperCase().replace(/[ .-]/g, ' ').replace('HD MA', 'HD MA')}` : ''}${ch(m[2])}`)
  add(/\b(?:ddp|dd\+|e-?ac-?3)(?:[ .]?([257][ .]?[01]))?(?:[ .]?(atmos))?/, (m) => `DD+${ch(m[1])}${m[2] ? ' Atmos' : ''}`)
  add(/\b(?:dd|ac-?3)(?![p+])(?:[ .]?([257][ .]?[01]))?/, (m) => `DD${ch(m[1])}`)
  add(/\baac(?:[ .]?([257][ .]?[01]))?/, (m) => `AAC${ch(m[1])}`)
  add(/\b(?:l?pcm)(?:[ .]?([257][ .]?[01]))?/, (m) => `PCM${ch(m[1])}`)
  add(/\bflac(?:[ .]?([257][ .]?[01]))?/, (m) => `FLAC${ch(m[1])}`)
  add(/\bopus(?:[ .]?([257][ .]?[01]))?/, (m) => `Opus${ch(m[1])}`)
  if (!found.some((f) => /Atmos/.test(f.label)) && /\batmos\b/i.test(t)) found.push({ at: 1e9, label: 'Atmos' })
  const seen = new Set<string>()
  return found
    .sort((a, b) => a.at - b.at)
    .map((f) => f.label.replace(/\s+/g, ' ').trim())
    .filter((l) => (seen.has(l) ? false : (seen.add(l), true)))
}

export function streamDetails(s: { name?: string; title?: string; description?: string; filename?: string }): StreamDetails {
  const all = [s.name, s.title, s.description, s.filename].filter(Boolean).join('\n')
  const t = all.replace(/[._]/g, ' ')
  const resolution = /\b(2160p|4k|uhd)\b/i.test(t)
    ? '4K'
    : /\b1080p\b/i.test(t)
      ? '1080p'
      : /\b720p\b/i.test(t)
        ? '720p'
        : /\b(480p|576p|sd)\b/i.test(t)
          ? 'SD'
          : undefined
  const hdr: string[] = []
  if (/\b(dv|dovi|dolby ?vision)\b/i.test(t)) hdr.push('Dolby Vision')
  if (/\bhdr10\+|hdr10plus\b/i.test(t)) hdr.push('HDR10+')
  else if (/\bhdr(10)?\b/i.test(t)) hdr.push('HDR')
  const source = /\bremux\b/i.test(t)
    ? 'Remux'
    : /\b(blu-?ray|bdrip|brrip)\b/i.test(t)
      ? 'BluRay'
      : /\bweb-?dl\b/i.test(t)
        ? 'WEB-DL'
        : /\bwebrip\b/i.test(t)
          ? 'WEBRip'
          : /\bhdtv\b/i.test(t)
            ? 'HDTV'
            : /\b(cam|ts|telesync|hdcam)\b/i.test(t)
              ? 'CAM'
              : undefined

  const languages: string[] = []
  const push = (l: string) => {
    const k = l === 'multi' ? l : normalizeLang(l)
    if (k !== 'und' && !languages.includes(k)) languages.push(k)
  }
  flagsOf(all).forEach(push)
  const fileish = [s.filename, (s.title ?? '').split('\n')[0]].filter(Boolean).join(' ').replace(/[._]/g, ' ')
  for (const [re, lang] of WORD_LANG) if (re.test(fileish)) push(lang)
  // A release named in Cyrillic (Torrentio shows the torrent's own name) is a Russian/Ukrainian release.
  const named = (s.title ?? '').split('\n')[0]
  if (/[іїєґІЇЄҐ]/.test(named)) push('uk')
  else if (/[\u0400-\u04FF]/.test(named)) push('ru')
  if (/\b(multi|dual[ -]?audio|dual)\b/i.test(fileish) && languages.length < 2) push('multi')

  const sizeM = /(\d+(?:[.,]\d+)?)\s*(GB|MB|TB)\b/i.exec(all)
  const size = sizeM ? `${sizeM[1].replace(',', '.')} ${sizeM[2].toUpperCase()}` : undefined
  const cached = /\+\]|⚡/.test(s.name ?? '') || /\[(rd|pm|ad|dl|oc|tb)\+/i.test(s.name ?? '')

  return { resolution, hdr, source, audio: audioOf(t), languages, size, cached }
}

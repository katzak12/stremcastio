// UI strings, one file per language (en.ts is the reference). A new install starts in the phone's language when we
// have it, else English; Settings → Languages and the intro's first page change it.

import { en } from './en'
import { nl } from './nl'
import { es } from './es'
import { pt } from './pt'
import { fr } from './fr'
import { it } from './it'
import { tr } from './tr'
import { ru } from './ru'
import { ja } from './ja'
import { zh } from './zh'
import { id } from './id'
import type { Strings } from './en'

export type { Strings }

const STRINGS: Record<string, Strings> = { en, nl, es, pt, fr, it, tr, ru, ja, zh, id }

/** Languages the app itself can be shown in (native names). */
export const APP_LANGUAGES: { key: string; name: string }[] = [
  { key: 'en', name: 'English' },
  { key: 'es', name: 'Español' },
  { key: 'pt', name: 'Português' },
  { key: 'fr', name: 'Français' },
  { key: 'it', name: 'Italiano' },
  { key: 'tr', name: 'Türkçe' },
  { key: 'ru', name: 'Русский' },
  { key: 'ja', name: '日本語' },
  { key: 'zh', name: '中文' },
  { key: 'id', name: 'Bahasa Indonesia' },
  { key: 'nl', name: 'Nederlands' },
]

/** The active strings. Mutated in place by setAppLanguage so existing imports stay valid. */
export const t: Strings = { ...en }

let current = 'en'

export function setAppLanguage(code: string | undefined): void {
  const next = code && STRINGS[code] ? code : 'en'
  if (next === current) return
  current = next
  Object.assign(t, STRINGS[next])
}

export function stringsFor(code: string): Strings {
  return STRINGS[code] ?? en
}

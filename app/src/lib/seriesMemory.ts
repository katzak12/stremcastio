// The subtitle (language + source) chosen for a series, so the next episodes and later sessions pick the same.

import AsyncStorage from '@react-native-async-storage/async-storage'
import type { SubtitleOption } from './subtitles'

export type SeriesChoice = { lang: string; source: string }
const key = (imdbId: string) => `stremcastio.series.${imdbId}`

export async function getSeriesChoice(imdbId: string): Promise<SeriesChoice | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(key(imdbId))) ?? 'null') as SeriesChoice | null
  } catch {
    return null
  }
}

export async function saveSeriesChoice(imdbId: string, choice: SeriesChoice | null): Promise<void> {
  await AsyncStorage.setItem(key(imdbId), JSON.stringify(choice)).catch(() => {})
}

/** Best option for a remembered choice: same language and source, else same language. Options are ranked already. */
export function pickRemembered(options: SubtitleOption[], choice: SeriesChoice | null): SubtitleOption | undefined {
  if (!choice) return undefined
  return options.find((o) => o.lang === choice.lang && o.source === choice.source) ?? options.find((o) => o.lang === choice.lang)
}

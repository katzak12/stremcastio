// Remember the last JavaScript error, so a crash can be diagnosed from Settings → Info afterwards.

import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = 'stremcastio.lastError.v1'

export async function saveError(error: unknown, where: string): Promise<void> {
  const e = error instanceof Error ? error : new Error(String(error))
  const text = `${new Date().toISOString()} [${where}] ${e.name}: ${e.message}\n${(e.stack ?? '').split('\n').slice(0, 6).join('\n')}`
  await AsyncStorage.setItem(KEY, text).catch(() => {})
}

export async function lastError(): Promise<string | null> {
  return AsyncStorage.getItem(KEY).catch(() => null)
}

/** Fatal JS errors would close the app; record them first. */
export function installGlobalErrorLog(): void {
  const g = globalThis as { ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } }
  const eu = g.ErrorUtils
  if (!eu) return
  const previous = eu.getGlobalHandler()
  eu.setGlobalHandler((e, fatal) => {
    saveError(e, fatal ? 'fatal' : 'error').finally(() => previous(e, fatal))
  })
}

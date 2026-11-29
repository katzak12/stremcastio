// Two small notices on the main screen: a link was just copied (e.g. in Stremio), and a newer version exists.

import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { useEffect, useState } from 'react'
import { AppState, Platform } from 'react-native'
import { pasteboardChangeCount } from '../../modules/pasteboard-state/src'
import { appVersionNumber } from './appVersion'
import { extractUrl } from './stream'
import { checkForUpdate, type Update } from './updates'

const CLIP_KEY = 'stremcastio.clipHandled.v1'

/** Something new to copy from, as a stamp: iOS's pasteboard change count (no paste prompt), on Android the text. */
async function clipStamp(): Promise<string> {
  if (Platform.OS === 'ios') return String((await pasteboardChangeCount()) ?? '')
  return (await Clipboard.getStringAsync().catch(() => '')) ?? ''
}

/**
 * When the app comes to the front with a newly copied link, say so next to Paste. On iOS we only ask whether there
 * is a URL (no paste prompt); the native paste button then reads it with the user's tap.
 */
export function useCopiedLink(): { clipHasUrl: boolean; markClipHandled: () => Promise<void> } {
  const [clipHasUrl, setClipHasUrl] = useState(false)
  useEffect(() => {
    const check = async () => {
      try {
        const stamp = await clipStamp()
        const handled = await AsyncStorage.getItem(CLIP_KEY).catch(() => null)
        if (stamp && stamp === handled) return setClipHasUrl(false)
        if (Platform.OS === 'ios') setClipHasUrl(await Clipboard.hasUrlAsync())
        else setClipHasUrl(!!extractUrl(stamp))
      } catch {
        setClipHasUrl(false)
      }
    }
    check()
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check())
    return () => sub.remove()
  }, [])
  const markClipHandled = async () => {
    setClipHasUrl(false)
    const stamp = await clipStamp()
    if (stamp) AsyncStorage.setItem(CLIP_KEY, stamp).catch(() => {})
  }
  return { clipHasUrl, markClipHandled }
}

/** A newer release on GitHub (checked at most every 12 h, see updates.ts); set to null to hide the card. */
export function useUpdateCheck(): [Update | null, (u: Update | null) => void] {
  const [updateInfo, setUpdateInfo] = useState<Update | null>(null)
  useEffect(() => {
    checkForUpdate(appVersionNumber()).then(setUpdateInfo)
  }, [])
  return [updateInfo, setUpdateInfo]
}

// Back from the background the Cast session is often gone, and the SDK doesn't always rejoin by itself (Guus had to
// tap the Cast icon and pick the TV). This joins the remembered TV again; joining a TV that still runs our receiver
// attaches to it and the video keeps playing.

import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import GoogleCast, { CastState, type Device, type RemoteMediaClient } from 'react-native-google-cast'
import { getRememberedDevice, pingTv } from './castConnect'

type Opts = {
  /** The TV we are connected to, if any. */
  deviceId?: string
  connected: boolean
  client: RemoteMediaClient | null
  castState: CastState | null | undefined
  /** TVs seen by discovery. */
  devices: Device[]
  /** Something of ours is (or was just) on the TV: worth checking the connection when the app comes back. */
  watching: boolean
  /** The bar shows "Reconnecting…". */
  reconnecting: boolean
}

/** Keeps the connection to the TV alive across app switches; returns rejoin() for a manual retry. */
export function useTvRejoin({ deviceId, connected, client, castState, devices, watching, reconnecting }: Opts) {
  const activeAt = useRef(Date.now())
  const busy = useRef(false)
  const rejoin = useCallback(
    async (dropFirst = false) => {
      if (busy.current) return
      busy.current = true
      try {
        const id = deviceId ?? (await getRememberedDevice())
        if (!id) return
        const sm = GoogleCast.getSessionManager()
        if (dropFirst) await sm.endCurrentSession(false).catch(() => {})
        await sm.startSession(id).catch(() => false)
      } finally {
        busy.current = false
      }
    },
    [deviceId],
  )

  // Coming back to the app: look for TVs at once (active scan), and check a connection the SDK still calls
  // "connected": after the phone slept it is often dead, and every button then hangs. Rejoin straight away.
  const live = useRef({ watching, connected, client })
  live.current = { watching, connected, client }
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') return
      activeAt.current = Date.now()
      if (!live.current.watching) return
      const dm = GoogleCast.getDiscoveryManager()
      dm.setPassiveScan(false).catch(() => {})
      dm.startDiscovery().catch(() => {})
      const c = live.current.client
      if (live.current.connected && c) {
        if ((await pingTv(c, 2500)) === 'timeout') rejoin(true)
        else c.requestStatus().catch(() => {})
      }
    })
    return () => sub.remove()
  }, [rejoin])

  // While the bar says "Reconnecting…": try right away, again as soon as the TV shows up in discovery,
  // and every 3 s; a resume the SDK leaves hanging in CONNECTING for 6 s is restarted.
  const rememberedId = useRef<string | null>(null)
  useEffect(() => {
    getRememberedDevice().then((id) => (rememberedId.current = id))
  }, [connected])
  const tvVisible = devices.some((d) => d.deviceId === (deviceId ?? rememberedId.current))
  useEffect(() => {
    if (!reconnecting) return
    if (connected) {
      // Connected again but no status yet: ask the TV what it is playing, until it answers.
      client?.requestStatus().catch(() => {})
      const again = setInterval(() => client?.requestStatus().catch(() => {}), 2000)
      return () => clearInterval(again)
    }
    // Only right after returning to the app; a session the user ended on the TV stays ended.
    if (Date.now() - activeAt.current > 30000) return
    if (castState === CastState.CONNECTING) {
      const stuck = setTimeout(() => rejoin(true), 6000)
      return () => clearTimeout(stuck)
    }
    rejoin()
    const again = setInterval(() => rejoin(), 3000)
    return () => clearInterval(again)
  }, [reconnecting, connected, castState, client, rejoin, tvVisible])

  return rejoin
}

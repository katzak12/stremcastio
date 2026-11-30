// Watches playback on the TV and loads the video again when it is stuck. One place decides, so two checks never
// reload at the same moment:
// - Right after a load (start-up): retry on a TV error, and when the TV stays on "Default Media Receiver" for 20 s
//   (max 2 retries, then give up with a message). If the TV starts far ahead of where we asked (seen with
//   Real-Debrid's stream), put it back once.
// - While playing: BUFFERING/LOADING for 25 s → load again at the same spot (at most every 2 min), and play after a
//   pause of more than 10 min → load again (the link may have expired).
// Nothing reloads while the app is still preparing a load (busy, e.g. warming up Real-Debrid).

import { useEffect, useRef } from 'react'
import { MediaPlayerIdleReason, MediaPlayerState, type RemoteMediaClient } from 'react-native-google-cast'

const START_RETRY_MS = 20000
const STUCK_MS = 25000
const LONG_PAUSE_MS = 10 * 60000

type Opts = {
  client: RemoteMediaClient | null
  playerState: MediaPlayerState | null | undefined
  idleReason: MediaPlayerIdleReason | null | undefined
  position: number | null | undefined
  /** Our video is on the TV. */
  ours: boolean
  /** The app is preparing a load right now. */
  busy: boolean
  /** Load the video on the TV again at this position (and subtitle offset). */
  reload: (startTime: number, offset?: number) => void
  /** The TV reported an error for the stream we sent. */
  onTvError: () => void
  /** Retries are used up. */
  onGiveUp: () => void
}

export function usePlaybackGuard(o: Opts) {
  const live = useRef(o)
  live.current = o
  const startUp = useRef<{ at: number; startTime: number; offset: number; retries: number } | null>(null)
  const startPos = useRef<{ at: number; startTime: number } | null>(null)
  const retrying = useRef(false)
  const lastUnstick = useRef(0)
  const pausedAt = useRef<number | null>(null)
  const { client, playerState, idleReason, position, ours } = o

  /** Call after every successful load. */
  const loaded = (startTime: number, offset: number) => {
    startPos.current = { at: Date.now(), startTime }
    startUp.current = { at: Date.now(), startTime, offset, retries: retrying.current ? (startUp.current?.retries ?? 0) : 0 }
    retrying.current = false
  }

  // Start-up: retry on an error, or when nothing starts within 20 s.
  useEffect(() => {
    const watch = startUp.current
    if (!watch || !client) return
    if (playerState === MediaPlayerState.PLAYING) {
      startUp.current = null
      return
    }
    const retry = (tvError: boolean) => {
      if (live.current.busy) return
      if (watch.retries >= 2) {
        startUp.current = null
        live.current.onGiveUp()
        return
      }
      watch.retries += 1
      watch.at = Date.now()
      if (tvError) live.current.onTvError()
      retrying.current = true
      live.current.reload(watch.startTime, watch.offset)
    }
    const failed = playerState === MediaPlayerState.IDLE && idleReason === MediaPlayerIdleReason.ERROR
    if (failed && Date.now() - watch.at <= 60000) {
      const timer = setTimeout(() => retry(true), 1500)
      return () => clearTimeout(timer)
    }
    if (playerState == null || playerState === MediaPlayerState.IDLE) {
      const timer = setTimeout(() => {
        const st = live.current.playerState
        if (startUp.current === watch && (st == null || st === MediaPlayerState.IDLE)) retry(false)
      }, Math.max(0, START_RETRY_MS - (Date.now() - watch.at)))
      return () => clearTimeout(timer)
    }
  }, [playerState, idleReason, client])

  // Start-up: the TV should start where we asked; put it back once if it jumped more than 90 s ahead.
  useEffect(() => {
    const w = startPos.current
    if (!w || !client || playerState !== MediaPlayerState.PLAYING || position == null) return
    const since = (Date.now() - w.at) / 1000
    if (position - (w.startTime + since) > 90) {
      startPos.current = null
      client.seek({ position: w.startTime }).catch(() => {})
    } else if (since > 20) startPos.current = null
  }, [position, playerState, client])

  // While playing: stuck loading for a while → load again at the same spot.
  useEffect(() => {
    const loading = playerState === MediaPlayerState.BUFFERING || playerState === MediaPlayerState.LOADING
    if (!loading || !ours || !client) return
    const timer = setTimeout(async () => {
      if (startUp.current || live.current.busy) return
      if (Date.now() - lastUnstick.current < 2 * 60000) return
      lastUnstick.current = Date.now()
      const pos = (await client.getStreamPosition().catch(() => null)) ?? live.current.position ?? 0
      live.current.reload(pos)
    }, STUCK_MS)
    return () => clearTimeout(timer)
  }, [playerState, ours, client])

  // Long pauses.
  useEffect(() => {
    if (playerState === MediaPlayerState.PAUSED) pausedAt.current ??= Date.now()
    else if (playerState === MediaPlayerState.PLAYING) pausedAt.current = null
  }, [playerState])
  /** The play button: after a long pause, load again at the same spot instead of just playing. */
  const resumeOrReload = async () => {
    if (!client) return
    const longPause = pausedAt.current != null && Date.now() - pausedAt.current > LONG_PAUSE_MS
    if (longPause && ours) {
      pausedAt.current = null
      const pos = (await client.getStreamPosition().catch(() => null)) ?? position ?? 0
      live.current.reload(pos)
      return
    }
    client.play().catch(() => {})
  }

  /** False in the first seconds after a load, while the TV's position may still be off. */
  const settled = () => startPos.current == null

  return { loaded, settled, resumeOrReload }
}

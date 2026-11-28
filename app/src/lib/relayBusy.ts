// Cloudflare's free plan answers 429 once a relay used up its daily requests (it never bills).
let busyListener: (() => void) | null = null
export function onRelayBusy(fn: (() => void) | null): void {
  busyListener = fn
}
export function noteRelayStatus(status: number): void {
  if (status === 429) busyListener?.()
}

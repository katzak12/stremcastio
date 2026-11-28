// Popular Stremio stream add-ons that work with debrid services. The app asks the user's own add-on for
// the next episode and for other versions of a film; each needs the user's personal install link
// (it carries their debrid settings), made on the service's own setup page.

export type StreamService = { key: string; name: string; configure?: string }

export const STREAM_SERVICES: StreamService[] = [
  { key: 'torrentio', name: 'Torrentio', configure: 'https://torrentio.strem.fun/configure' },
  { key: 'aiostreams', name: 'AIOStreams', configure: 'https://aiostreams.elfhosted.com/stremio/configure' },
  { key: 'comet', name: 'Comet', configure: 'https://comet.elfhosted.com/configure' },
  { key: 'mediafusion', name: 'MediaFusion', configure: 'https://mediafusion.elfhosted.com/configure' },
  { key: 'other', name: '' },
]

/** Which service an install link belongs to, by its address. */
export function serviceOf(link: string): StreamService | undefined {
  const host = link.replace(/^(stremio|https?):\/\//i, '').split('/')[0].toLowerCase()
  return STREAM_SERVICES.find((s) => s.key !== 'other' && host.includes(s.key))
}

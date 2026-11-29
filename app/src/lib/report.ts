// "Report a problem": opens a new GitHub issue with the app version and diagnostics filled in.
// Issues are public, so links are cut down to their host and long keys are hidden first:
// stream links carry debrid keys (e.g. Torrentio's /resolve/realdebrid/KEY/…).

const NEW_ISSUE = 'https://github.com/katzak12/stremcastio/issues/new'

/** Keeps only the host of every link and hides anything that looks like a key or token. */
export function redact(text: string): string {
  return text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/([^/\s?#]+)[^\s]*/gi, (_m, host: string) => `[link: ${host.replace(/^.*@/, '')}]`)
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[hidden]')
}

export function reportUrl(opts: { version: string; platform: string; diagnostics?: string; error?: string | null }): string {
  const body = [
    '**What happened?**',
    '',
    '(Describe what you did and what went wrong. A screenshot helps.)',
    '',
    '**App**',
    `${opts.version} · ${opts.platform}`,
    '',
    '**Diagnostics**',
    '```',
    redact([opts.diagnostics ?? '', opts.error ? `Last error: ${opts.error}` : ''].filter(Boolean).join('\n')).slice(0, 3000),
    '```',
  ].join('\n')
  return `${NEW_ISSUE}?${new URLSearchParams({ title: 'Problem: ', body }).toString()}`
}

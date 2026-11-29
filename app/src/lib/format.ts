// Small text helpers shared by the screens.

/** "English", "English", "Dutch" -> "English 1", "English 2", "Dutch" so the chips can be told apart. */
export function numbered<T extends { label: string }>(items: T[]): T[] {
  const total: Record<string, number> = {}
  for (const it of items) total[it.label] = (total[it.label] ?? 0) + 1
  const seen: Record<string, number> = {}
  return items.map((it) => {
    if (total[it.label] < 2) return it
    seen[it.label] = (seen[it.label] ?? 0) + 1
    return { ...it, label: `${it.label} ${seen[it.label]}` }
  })
}

export function episodeLabel(next: { season: number; episode: number; name?: string }): string {
  return `S${String(next.season).padStart(2, '0')}E${String(next.episode).padStart(2, '0')}${next.name ? ` · ${next.name}` : ''}`
}

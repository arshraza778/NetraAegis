const pad = (n: number) => String(n).padStart(2, '0')

/** Local `HH:MM` */
export const hm = (ts: number) => {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "2 h 38 min", "45 min", "under a minute" */
export function formatSpan(minutes: number): string {
  const m = Math.round(minutes)
  if (m < 1) return 'under a minute'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return rest ? `${h} h ${rest} min` : `${h} h`
}

/** Local `YYYY-MM-DD` boundaries; undefined for invalid input. */
export function dayBoundary(value: string, edge: 'start' | 'end'): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return undefined
  return edge === 'start' ? date.getTime() : new Date(y, m - 1, d + 1).getTime() - 1
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

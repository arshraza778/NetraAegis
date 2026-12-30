const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const shortTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

const numberFormatter = new Intl.NumberFormat('en-IN')

/** 24-hour clock with seconds, e.g. 14:05:09 */
export const formatTime = (ts: number) => timeFormatter.format(ts)

/** 24-hour clock without seconds, e.g. 14:05 */
export const formatShortTime = (ts: number) => shortTimeFormatter.format(ts)

/** e.g. Thu, 10 Dec */
export const formatDate = (ts: number) => dateFormatter.format(ts)

export const formatNumber = (n: number) => numberFormatter.format(n)

/** Compact relative time: "just now", "4m ago", "2h ago". */
export function formatRelative(ts: number, now: number) {
  const seconds = Math.max(0, Math.round((now - ts) / 1000))
  if (seconds < 45) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  return `${hours}h ago`
}

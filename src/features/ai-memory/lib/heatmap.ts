import type { CameraZone, EventType } from '@/features/dashboard/types'
import type { HistoryEntry } from '@/features/event-history/types'

import type { HeatmapCell } from '../types'

export const ZONE_ORDER: CameraZone[] = ['entry', 'parking', 'lobby', 'amenity', 'perimeter']

/** Existing events counted by zone and local hour of day. Events with no camera have no zone and are reported separately. */
export function buildHeatmap(scoped: HistoryEntry[], type: EventType | 'all') {
  const counts = new Map<string, number>()
  let unplaced = 0
  let total = 0
  for (const { event, zone } of scoped) {
    if (type !== 'all' && event.type !== type) continue
    if (!zone) {
      unplaced += 1
      continue
    }
    total += 1
    const key = `${zone}|${new Date(event.timestamp).getHours()}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const cells: HeatmapCell[] = []
  for (const zone of ZONE_ORDER) for (let hour = 0; hour < 24; hour++) cells.push({ zone, hour, count: counts.get(`${zone}|${hour}`) ?? 0 })
  return { cells, max: Math.max(0, ...cells.map((c) => c.count)), total, unplaced }
}

import { createStore, useStore } from '@/lib/create-store'

import { DEMO_CAMERAS, DEMO_DETECTION_COUNTS, DEMO_EVENTS } from './data/demo-data'
import type { ActivityEvent, DetectionCategory, FeedFilter, GridLayout } from './types'

export interface DashboardState {
  /** Camera highlighted across grid, map and AI panel */
  selectedCameraId: string | null
  gridLayout: GridLayout
  gridPage: number
  /** Camera open in the enlarged viewer dialog */
  viewerCameraId: string | null
  events: ActivityEvent[]
  detectionCounts: Record<DetectionCategory, number>
  feedLive: boolean
  feedFilter: FeedFilter
  /** Must start collapsed */
  aiPanelOpen: boolean
}

const MAX_EVENTS = 60

export const dashboardStore = createStore<DashboardState>({
  selectedCameraId: null,
  gridLayout: 3,
  gridPage: 0,
  viewerCameraId: null,
  events: DEMO_EVENTS,
  detectionCounts: DEMO_DETECTION_COUNTS,
  feedLive: true,
  feedFilter: 'all',
  aiPanelOpen: false,
})

export function useDashboard<S>(selector: (state: DashboardState) => S) {
  return useStore(dashboardStore, selector)
}

export const pageSize = (layout: GridLayout) => layout * layout

export const pageCount = (layout: GridLayout) => Math.ceil(DEMO_CAMERAS.length / pageSize(layout))

function pageOf(cameraId: string, layout: GridLayout) {
  const index = DEMO_CAMERAS.findIndex((camera) => camera.id === cameraId)
  return index < 0 ? 0 : Math.floor(index / pageSize(layout))
}

/**
 * Keeps the feed at MAX_EVENTS by dropping the oldest non-alert events first.
 * Alerts are never dropped: their acknowledged / resolved state lives only here,
 * and other pages would otherwise fall back to the seed copy and show stale state.
 */
export function trimEvents(events: ActivityEvent[]): ActivityEvent[] {
  let excess = events.length - MAX_EVENTS
  if (excess <= 0) return events
  const kept: ActivityEvent[] = []
  for (let i = events.length - 1; i >= 0; i--) {
    if (excess > 0 && events[i].type !== 'alert') {
      excess -= 1
      continue
    }
    kept.push(events[i])
  }
  return kept.reverse()
}

const set = dashboardStore.setState

export const dashboardActions = {
  /** Select a camera and bring it into view in the grid. */
  selectCamera(cameraId: string | null) {
    set((s) =>
      cameraId
        ? { selectedCameraId: cameraId, gridPage: pageOf(cameraId, s.gridLayout) }
        : { selectedCameraId: null },
    )
  },
  toggleCamera(cameraId: string) {
    set((s) =>
      s.selectedCameraId === cameraId
        ? { selectedCameraId: null }
        : { selectedCameraId: cameraId, gridPage: pageOf(cameraId, s.gridLayout) },
    )
  },
  openViewer(cameraId: string) {
    set((s) => ({
      viewerCameraId: cameraId,
      selectedCameraId: cameraId,
      gridPage: pageOf(cameraId, s.gridLayout),
    }))
  },
  closeViewer() {
    set({ viewerCameraId: null })
  },
  setGridLayout(layout: GridLayout) {
    set((s) => ({
      gridLayout: layout,
      gridPage: s.selectedCameraId ? pageOf(s.selectedCameraId, layout) : 0,
    }))
  },
  setGridPage(page: number) {
    set((s) => ({ gridPage: Math.min(Math.max(page, 0), pageCount(s.gridLayout) - 1) }))
  },
  acknowledge(eventId: string) {
    const now = Date.now()
    set((s) => ({
      events: s.events.map((e) =>
        e.id === eventId && !e.acknowledged ? { ...e, acknowledged: true, acknowledgedAt: now } : e,
      ),
    }))
  },
  acknowledgeAll() {
    const now = Date.now()
    set((s) => ({
      events: s.events.map((e) =>
        e.type === 'alert' && !e.acknowledged ? { ...e, acknowledged: true, acknowledgedAt: now } : e,
      ),
    }))
  },
  /** Closes an alert. It is acknowledged as well, so every surface that only knows "acknowledged" stays correct. */
  resolve(eventId: string) {
    const now = Date.now()
    set((s) => ({
      events: s.events.map((e) =>
        e.id === eventId && e.type === 'alert' && !e.resolved
          ? { ...e, resolved: true, resolvedAt: now, acknowledged: true, acknowledgedAt: e.acknowledgedAt ?? now }
          : e,
      ),
    }))
  },
  /** Returns a resolved alert to Active (awaiting review). No effect on alerts that are not resolved. */
  reopen(eventId: string) {
    set((s) => ({
      events: s.events.map((e) =>
        e.id === eventId && e.type === 'alert' && e.resolved
          ? { ...e, resolved: false, resolvedAt: undefined, acknowledged: false, acknowledgedAt: undefined }
          : e,
      ),
    }))
  },
  pushEvent(event: ActivityEvent) {
    set((s) => ({
      events: trimEvents([event, ...s.events]),
      detectionCounts: event.category
        ? { ...s.detectionCounts, [event.category]: s.detectionCounts[event.category] + 1 }
        : s.detectionCounts,
    }))
  },
  setFeedLive(live: boolean) {
    set({ feedLive: live })
  },
  setFeedFilter(filter: FeedFilter) {
    set({ feedFilter: filter })
  },
  setAiPanelOpen(open: boolean) {
    set({ aiPanelOpen: open })
  },
}

/** Unacknowledged alerts, newest first. Use inside useMemo on `events`. */
export const selectOpenAlerts = (events: ActivityEvent[]) =>
  events.filter((e) => e.type === 'alert' && !e.acknowledged)

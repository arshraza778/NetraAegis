import { useEffect } from 'react'

import { createSimulatedEvent } from '../data/demo-data'
import { dashboardActions, useDashboard } from '../store'

const INTERVAL_MS = 9000

/** Pushes a simulated event into the activity feed while the feed is live. */
export function useSimulatedActivity() {
  const live = useDashboard((s) => s.feedLive)

  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => {
      dashboardActions.pushEvent(createSimulatedEvent())
    }, INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [live])
}

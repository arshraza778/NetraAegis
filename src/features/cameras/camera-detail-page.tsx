import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, VideoOff } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DEMO_CAMERAS, getCamera } from '@/features/dashboard/data/demo-data'
import { useDashboard } from '@/features/dashboard/store'
import type { ActivityEvent } from '@/features/dashboard/types'
import { useNow } from '@/hooks/use-now'

import { ActivityTimeline } from './components/activity-timeline'
import { CameraMonitor } from './components/camera-monitor'
import { ConnectionPanel, HealthPanel, LocationPanel } from './components/camera-info-panels'
import { HealthBadge } from './components/health-badge'
import { getCameraHealth } from './data/camera-health'
import { getCameraHistory } from './data/camera-timeline'

interface DetailState {
  directorySearch?: string
}

/** Live Cameras → single camera monitoring view. */
export function CameraDetailPage() {
  const { cameraId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const directorySearch = ((location.state ?? {}) as DetailState).directorySearch ?? ''
  const now = useNow(1000)

  const camera = getCamera(cameraId)
  const index = camera ? DEMO_CAMERAS.indexOf(camera) : -1
  const gridHref = `/cameras${directorySearch}`

  const go = useCallback(
    (delta: number) => {
      if (index < 0) return
      const next = DEMO_CAMERAS[(index + delta + DEMO_CAMERAS.length) % DEMO_CAMERAS.length]
      // Replace so browser Back returns to the grid rather than stepping through cameras
      navigate(`/cameras/${next.id}`, { replace: true, state: { directorySearch } })
    },
    [index, navigate, directorySearch],
  )
  const returnToGrid = useCallback(() => navigate(gridHref), [navigate, gridHref])

  // Timeline = simulated history + shared dashboard events for this camera + local test results
  const sharedEvents = useDashboard((s) => s.events)
  const [localEvents, setLocalEvents] = useState<ActivityEvent[]>([])
  const addEvent = useCallback((e: ActivityEvent) => setLocalEvents((list) => [e, ...list]), [])
  const timeline = useMemo(() => {
    if (!camera) return []
    return [
      ...localEvents.filter((e) => e.cameraId === camera.id),
      ...sharedEvents.filter((e) => e.cameraId === camera.id),
      ...getCameraHistory(camera),
    ].sort((a, b) => b.timestamp - a.timestamp)
  }, [camera, localEvents, sharedEvents])

  // Keyboard: ← → switch camera, F fullscreen
  const fullscreenToggle = useRef<(() => void) | null>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'f' || e.key === 'F') fullscreenToggle.current?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  if (!camera) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <VideoOff className="size-6 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">Camera “{cameraId}” not found</p>
          <p className="text-sm text-muted-foreground">It may have been removed or the link is incorrect.</p>
        </div>
        <Button asChild size="sm">
          <Link to="/cameras">Return to grid</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link to={gridHref} className="hover:text-foreground">
                Live Cameras
              </Link>
              <ChevronRight className="size-3" />
              <span className="text-foreground" aria-current="page">
                {camera.id}
              </span>
            </nav>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight">{camera.name}</h1>
              <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{camera.id}</span>
              {camera.status === 'alert' && (
                <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">ALERT</span>
              )}
              <HealthBadge health={getCameraHealth(camera.id)} />
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{camera.location}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 @min-[1080px]:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-5">
            <CameraMonitor
              camera={camera}
              now={now}
              position={index + 1}
              total={DEMO_CAMERAS.length}
              onPrevious={() => go(-1)}
              onNext={() => go(1)}
              onReturnToGrid={returnToGrid}
              fullscreenRef={fullscreenToggle}
            />
            <ActivityTimeline key={camera.id} events={timeline} now={now} />
          </div>

          <div className="flex flex-col gap-5">
            <ConnectionPanel key={camera.id} camera={camera} now={now} onEvent={addEvent} />
            <HealthPanel camera={camera} />
            <LocationPanel camera={camera} />
          </div>
        </div>
      </div>
    </div>
  )
}

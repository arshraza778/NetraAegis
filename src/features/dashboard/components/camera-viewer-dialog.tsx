import { useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useNow } from '@/hooks/use-now'
import { cn } from '@/lib/utils'

import { DEMO_CAMERAS, getCamera } from '../data/demo-data'
import { STATUS_META } from '../lib/presentation'
import { dashboardActions, useDashboard } from '../store'
import { CameraFeed } from './camera-feed'

/** Enlarged single-camera view with previous / next navigation across all cameras. */
export function CameraViewerDialog() {
  const cameraId = useDashboard((s) => s.viewerCameraId)
  const camera = getCamera(cameraId)
  const now = useNow(1000)

  const index = camera ? DEMO_CAMERAS.indexOf(camera) : -1
  const go = (delta: number) => {
    const next = DEMO_CAMERAS[(index + delta + DEMO_CAMERAS.length) % DEMO_CAMERAS.length]
    dashboardActions.openViewer(next.id)
  }

  useEffect(() => {
    if (!camera) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const status = camera ? STATUS_META[camera.status] : null

  return (
    <Dialog open={!!camera} onOpenChange={(open) => !open && dashboardActions.closeViewer()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-5xl">
        {camera && status && (
          <>
            <div className="flex items-center gap-3 border-b border-border px-5 py-3.5 pr-12">
              <camera.icon className="size-4 text-primary" />
              <div className="min-w-0">
                <DialogTitle className="text-sm">{camera.name}</DialogTitle>
                <DialogDescription className="text-xs">
                  {camera.id} · {camera.location}
                </DialogDescription>
              </div>
              <Badge
                variant={camera.status === 'online' ? 'success' : camera.status === 'alert' ? 'warning' : 'muted'}
                className="ml-auto"
              >
                <span className={cn('size-1.5 rounded-full', status.dot)} />
                {status.label}
              </Badge>
            </div>

            <CameraFeed camera={camera} now={now} size="large" />

            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
              <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
                <Spec label="Resolution" value={camera.resolution} />
                <Spec label="Frame rate" value={camera.fps ? `${camera.fps} fps` : '—'} />
                <Spec label="People in view" value={String(camera.peopleInView)} />
                <Spec label="Vehicles in view" value={String(camera.vehiclesInView)} />
                <Spec label="Zone" value={camera.zone.charAt(0).toUpperCase() + camera.zone.slice(1)} />
              </dl>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {index + 1} / {DEMO_CAMERAS.length}
                </span>
                <Button variant="outline" size="sm" onClick={() => go(-1)}>
                  <ChevronLeft /> Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => go(1)}>
                  Next <ChevronRight />
                </Button>
              </div>
            </div>
            <p className="border-t border-border bg-muted/40 px-5 py-2 text-[11px] text-muted-foreground">
              Simulated feed for demonstration — no CCTV stream is connected. Use ← → to switch cameras.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  )
}

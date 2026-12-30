import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, LayoutGrid, Maximize, Minimize } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CameraFeed } from '@/features/dashboard/components/camera-feed'
import type { Camera } from '@/features/dashboard/types'
import { useFullscreen } from '@/hooks/use-fullscreen'
import { cn } from '@/lib/utils'

import { isConnected } from '../lib/presentation'
import { ConnectionLabel } from './health-badge'

interface CameraMonitorProps {
  camera: Camera
  now: number
  position: number
  total: number
  onPrevious: () => void
  onNext: () => void
  onReturnToGrid: () => void
  /** Receives the fullscreen toggle so the page can bind the F key */
  fullscreenRef?: React.MutableRefObject<(() => void) | null>
}

/** Large simulated feed with navigation, fullscreen and return-to-grid controls. */
export function CameraMonitor({
  camera,
  now,
  position,
  total,
  onPrevious,
  onNext,
  onReturnToGrid,
  fullscreenRef,
}: CameraMonitorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { isFullscreen, isFallback, toggle, exit } = useFullscreen(containerRef)
  useEffect(() => {
    if (fullscreenRef) fullscreenRef.current = () => void toggle()
  }, [fullscreenRef, toggle])

  return (
    <section aria-label={`${camera.name} live view`} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div
        ref={containerRef}
        className={cn(
          'relative bg-black',
          isFullscreen && 'flex h-full w-full flex-col',
          isFallback && 'fixed inset-0 z-[60]',
        )}
      >
        {isFullscreen && (
          // Controls live inside the fullscreen element so they stay visible, in their
          // own bar above the feed so the feed's LIVE / clock overlay is never covered.
          <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-black px-5 py-3">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-white">{camera.name}</p>
              <p className="font-mono text-xs text-white/60">
                {camera.id} · {camera.location}
              </p>
            </div>
            <ConnectionLabel connected={isConnected(camera)} className="ml-2" />
            <div className="ml-auto flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onPrevious} aria-label="Previous camera" className="bg-white/10 text-white hover:bg-white/20">
                <ChevronLeft /> Prev
              </Button>
              <span className="font-mono text-xs text-white/70 tabular-nums">
                {position} / {total}
              </span>
              <Button variant="secondary" size="sm" onClick={onNext} aria-label="Next camera" className="bg-white/10 text-white hover:bg-white/20">
                Next <ChevronRight />
              </Button>
              <Button size="sm" onClick={() => void exit()} aria-label="Exit fullscreen">
                <Minimize /> Exit fullscreen
              </Button>
            </div>
          </div>
        )}

        <div className={cn(isFullscreen && 'flex min-h-0 flex-1 items-center justify-center')}>
          <CameraFeed camera={camera} now={now} size="large" className={cn(isFullscreen && 'h-full w-auto max-w-full')} />
        </div>
      </div>

      {/* Control bar */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2.5">
        <Button variant="outline" size="sm" onClick={onPrevious} aria-label="Previous camera">
          <ChevronLeft /> Previous
        </Button>
        <span className="px-1 font-mono text-xs text-muted-foreground tabular-nums" aria-label={`Camera ${position} of ${total}`}>
          {position} / {total}
        </span>
        <Button variant="outline" size="sm" onClick={onNext} aria-label="Next camera">
          Next <ChevronRight />
        </Button>
        <span className="mx-2 hidden text-[11px] text-muted-foreground @min-[720px]:inline">
          <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> switch · <kbd className="font-mono">F</kbd> fullscreen
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void toggle()} aria-label="Enter fullscreen">
            <Maximize /> Fullscreen
          </Button>
          <Button size="sm" onClick={onReturnToGrid}>
            <LayoutGrid /> Return to grid
          </Button>
        </div>
      </div>
    </section>
  )
}

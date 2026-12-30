import { useEffect } from 'react'
import { ChevronLeft, ChevronRight, Grid2x2, Grid3x3, Maximize2, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useNow } from '@/hooks/use-now'
import { cn } from '@/lib/utils'

import { DEMO_CAMERAS } from '../data/demo-data'
import { STATUS_META } from '../lib/presentation'
import { dashboardActions, pageCount, pageSize, useDashboard } from '../store'
import type { Camera, GridLayout } from '../types'
import { CameraFeed } from './camera-feed'

const LAYOUTS: { value: GridLayout; label: string; icon: typeof Grid3x3 }[] = [
  { value: 2, label: '2 × 2', icon: Grid2x2 },
  { value: 3, label: '3 × 3', icon: Grid3x3 },
]

export function CameraGrid() {
  const layout = useDashboard((s) => s.gridLayout)
  const page = useDashboard((s) => s.gridPage)
  const selectedId = useDashboard((s) => s.selectedCameraId)
  const viewerOpen = useDashboard((s) => s.viewerCameraId !== null)
  const now = useNow(1000)

  const size = pageSize(layout)
  const pages = pageCount(layout)
  const start = page * size
  const visible = DEMO_CAMERAS.slice(start, start + size)
  const emptySlots = size - visible.length

  // Keyboard paging with [ and ] (ignored while typing or when the viewer is open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (viewerOpen || target.closest('input, textarea, [contenteditable="true"]')) return
      if (e.key === ']') dashboardActions.setGridPage(page + 1)
      if (e.key === '[') dashboardActions.setGridPage(page - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [page, viewerOpen])

  return (
    <section className="flex flex-col rounded-xl border border-border bg-card" aria-label="Live cameras">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold">Live cameras</h2>
          <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {start + 1}–{start + visible.length} of {DEMO_CAMERAS.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Layout switch */}
          <div className="flex items-center rounded-md border border-border p-0.5" role="radiogroup" aria-label="Grid layout">
            {LAYOUTS.map((l) => (
              <Tooltip key={l.value}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={layout === l.value}
                    aria-label={`${l.label} layout`}
                    onClick={() => dashboardActions.setGridLayout(l.value)}
                    className={cn(
                      'flex size-7 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:text-foreground',
                      layout === l.value && 'bg-primary-subtle text-primary hover:text-primary',
                    )}
                  >
                    <l.icon className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{l.label} layout</TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Camera navigation */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous cameras"
              disabled={page === 0}
              onClick={() => dashboardActions.setGridPage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <div className="flex items-center gap-1 px-1" role="tablist" aria-label="Camera pages">
              {Array.from({ length: pages }, (_, i) => {
                const from = i * size + 1
                const to = Math.min((i + 1) * size, DEMO_CAMERAS.length)
                return (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === page}
                    aria-label={`Cameras ${from} to ${to}`}
                    onClick={() => dashboardActions.setGridPage(i)}
                    className={cn(
                      'h-7 rounded-md px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                      i === page && 'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground',
                    )}
                  >
                    {from}–{to}
                  </button>
                )
              })}
            </div>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next cameras"
              disabled={page >= pages - 1}
              onClick={() => dashboardActions.setGridPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </header>

      <div
        className={cn('grid gap-2 p-3', layout === 3 ? 'grid-cols-3' : 'grid-cols-2')}
        style={{ gridAutoRows: 'min-content' }}
      >
        {visible.map((camera) => (
          <CameraTile
            key={camera.id}
            camera={camera}
            now={now}
            selected={camera.id === selectedId}
          />
        ))}
        {Array.from({ length: emptySlots }, (_, i) => (
          <div
            key={`empty-${i}`}
            className="flex aspect-video flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground/60"
          >
            <Plus className="size-4" />
            <span className="text-[11px]">Empty slot</span>
          </div>
        ))}
      </div>
      <p className="px-4 pb-3 text-[11px] text-muted-foreground">
        Click a feed to select it · double-click to enlarge · <kbd className="font-mono">[</kbd>{' '}
        <kbd className="font-mono">]</kbd> to switch pages
      </p>
    </section>
  )
}

interface CameraTileProps {
  camera: Camera
  now: number
  selected: boolean
}

function CameraTile({ camera, now, selected }: CameraTileProps) {
  const status = STATUS_META[camera.status]

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${camera.name}, ${status.label}`}
      onClick={() => dashboardActions.toggleCamera(camera.id)}
      onDoubleClick={() => dashboardActions.openViewer(camera.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') dashboardActions.openViewer(camera.id)
        if (e.key === ' ') {
          e.preventDefault()
          dashboardActions.toggleCamera(camera.id)
        }
      }}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-lg border border-border outline-none transition-shadow',
        'focus-visible:ring-2 focus-visible:ring-ring',
        selected && 'border-primary ring-2 ring-primary/60',
        camera.status === 'alert' && !selected && 'border-warning/60',
      )}
    >
      <CameraFeed camera={camera} now={now} />

      <Button
        variant="secondary"
        size="icon-sm"
        aria-label={`Enlarge ${camera.name}`}
        onClick={(e) => {
          e.stopPropagation()
          dashboardActions.openViewer(camera.id)
        }}
        className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 hover:bg-primary"
      >
        <Maximize2 />
      </Button>
    </div>
  )
}

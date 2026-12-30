import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FlaskConical, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DEMO_CAMERAS, DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { useNow } from '@/hooks/use-now'

import { CameraCard } from './components/camera-card'
import { CameraTable } from './components/camera-table'
import { DirectoryToolbar } from './components/directory-toolbar'
import { getCameraHealth } from './data/camera-health'
import { isConnected } from './lib/presentation'
import { filterCameras, useCameraFilters } from './lib/use-camera-filters'

/** Live Cameras — directory of every camera in the society. */
export function CamerasPage() {
  const { filters, view, update, clear, active } = useCameraFilters()
  const { search } = useLocation()
  const now = useNow(1000)

  // The search box keeps its own text so fast typing is never overwritten by the
  // URL update (router search-param changes apply as a transition). The URL copy
  // is for sharing and for restoring the view when returning from a camera.
  const [query, setQuery] = useState(filters.query)
  const effective = useMemo(() => ({ ...filters, query }), [filters, query])
  const cameras = useMemo(() => filterCameras(DEMO_CAMERAS, effective), [effective])

  const change = (patch: Parameters<typeof update>[0]) => {
    if (patch.query !== undefined) setQuery(patch.query)
    update(patch)
  }
  const clearAll = () => {
    setQuery('')
    clear()
  }
  const anyActive = active || query !== ''

  const online = DEMO_CAMERAS.filter(isConnected).length
  const attention = DEMO_CAMERAS.filter((c) => getCameraHealth(c.id).level !== 'healthy').length

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Live Cameras</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {DEMO_SOCIETY.name} · {DEMO_CAMERAS.length} cameras ·{' '}
              <span className="text-success">{online} online</span> ·{' '}
              <span>{DEMO_CAMERAS.length - online} offline</span> ·{' '}
              <span className="text-warning">{attention} need attention</span>
            </p>
          </div>
          <p className="flex items-center gap-1.5 rounded-md border border-warning/25 bg-warning/10 px-2.5 py-1 text-xs text-amber-300">
            <FlaskConical className="size-3.5" />
            Simulated demo feeds — no live cameras connected
          </p>
        </div>

        <DirectoryToolbar filters={effective} view={view} onChange={change} />

        <div className="flex items-center justify-between text-xs text-muted-foreground" aria-live="polite">
          <span>
            Showing <span className="text-foreground tabular-nums">{cameras.length}</span> of {DEMO_CAMERAS.length} cameras
          </span>
          {anyActive && (
            <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={clearAll}>
              Clear filters
            </Button>
          )}
        </div>

        {cameras.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
            <SearchX className="size-6 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">No cameras match these filters</p>
              <p className="text-sm text-muted-foreground">Try a different search or location.</p>
            </div>
            <Button variant="outline" size="sm" onClick={clearAll}>
              Clear filters
            </Button>
          </div>
        ) : view === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 @min-[620px]:grid-cols-2 @min-[960px]:grid-cols-3 @min-[1320px]:grid-cols-4">
            {cameras.map((camera) => (
              <CameraCard key={camera.id} camera={camera} now={now} directorySearch={search} />
            ))}
          </div>
        ) : (
          <CameraTable cameras={cameras} directorySearch={search} />
        )}
      </div>
    </div>
  )
}

import { useCallback, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'

import { DEMO_CAMERAS, DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import type { CameraStatus } from '@/features/dashboard/types'
import { useNow } from '@/hooks/use-now'
import { usePersistentState } from '@/hooks/use-persistent-state'

import { CameraList } from './components/camera-list'
import { DetailsPanel } from './components/details-panel'
import { FilterPanel } from './components/filter-panel'
import { Legend } from './components/legend'
import { MapCanvas } from './components/map-canvas'
import { AREAS, LAYOUT_DISCLAIMER, PORTALS } from './data/layout'
import { countByStatus, isCameraShown } from './lib/coverage'
import { DEFAULT_FILTERS, normaliseFilters } from './lib/filters'
import { parseSelection, serialiseSelection } from './lib/selection'
import type { LayerKey, MapFilters, Selection } from './types'

/** Environment Map — simulated site layout with camera locations, coverage, zones and routes. */
export function EnvironmentMapPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const now = useNow(30_000)

  const [stored, setStored] = usePersistentState<MapFilters>('vi.envmap.filters', DEFAULT_FILTERS)
  const filters = useMemo(() => normaliseFilters(stored), [stored])

  // Selection lives in the URL so returning from a camera page restores it.
  // Unknown or stale IDs are ignored.
  const selection = useMemo<Selection | null>(() => {
    const parsed = parseSelection(params.get('sel'))
    if (!parsed) return null
    const exists =
      parsed.kind === 'camera'
        ? DEMO_CAMERAS.some((c) => c.id === parsed.id)
        : parsed.kind === 'area'
          ? AREAS.some((a) => a.id === parsed.id)
          : PORTALS.some((p) => p.id === parsed.id)
    return exists ? parsed : null
  }, [params])

  const select = useCallback(
    (next: Selection | null) => setParams(next ? { sel: serialiseSelection(next) } : {}, { replace: true }),
    [setParams],
  )
  const openCamera = useCallback((id: string) => navigate(`/cameras/${id}`), [navigate])

  const toggleLayer = (layer: LayerKey) => setStored({ ...filters, layers: { ...filters.layers, [layer]: !filters.layers[layer] } })
  const toggleStatus = (status: CameraStatus) =>
    setStored({ ...filters, statuses: { ...filters.statuses, [status]: !filters.statuses[status] } })

  // A selected camera that gets filtered out is cleared so the panel never describes a hidden marker
  const effectiveSelection =
    selection?.kind === 'camera' && !filters.statuses[DEMO_CAMERAS.find((c) => c.id === selection.id)!.status] ? null : selection

  const counts = countByStatus(DEMO_CAMERAS)
  const shown = DEMO_CAMERAS.filter((c) => isCameraShown(c, { ...filters, layers: { ...filters.layers, cameras: true } })).length

  return (
    <div className="@container h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Environment Map</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {DEMO_SOCIETY.name} · {DEMO_CAMERAS.length} cameras ·{' '}
              <span className="text-success">{counts.online} online</span> ·{' '}
              <span className="text-warning">{counts.alert} alert</span> ·{' '}
              <span>{counts.offline} offline</span>
            </p>
          </div>
          <p className="flex items-center gap-1.5 rounded-md border border-warning/25 bg-warning/10 px-2.5 py-1 text-xs text-amber-300">
            <FlaskConical className="size-3.5" />
            {LAYOUT_DISCLAIMER}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 @min-[1100px]:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-2">
            <MapCanvas filters={filters} selection={effectiveSelection} onSelect={select} onOpenCamera={openCamera} />
            <p className="text-[11px] text-muted-foreground">
              Schematic drawing in arbitrary units — areas, routes and coverage wedges are illustrative and not to scale. Camera positions
              and headings come from the shared demo camera records; no real geographic coordinates are used.
            </p>
          </div>

          <aside className="flex min-w-0 flex-col gap-4" aria-label="Map details and controls">
            <DetailsPanel selection={effectiveSelection} now={now} onSelect={select} />
            <FilterPanel
              filters={filters}
              counts={counts}
              shownCameras={shown}
              totalCameras={DEMO_CAMERAS.length}
              onToggleLayer={toggleLayer}
              onToggleStatus={toggleStatus}
              onReset={() => setStored(DEFAULT_FILTERS)}
            />
            <Legend />
            <CameraList filters={filters} selection={effectiveSelection} onSelect={select} />
          </aside>
        </div>
      </div>
    </div>
  )
}

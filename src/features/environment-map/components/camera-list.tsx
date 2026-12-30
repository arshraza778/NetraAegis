import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { STATUS_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera, CameraStatus } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

import type { MapFilters, Selection } from '../types'
import { SectionCard } from './section-card'

interface CameraListProps {
  filters: MapFilters
  selection: Selection | null
  onSelect: (selection: Selection) => void
}

/** Text companion to the map: every camera, grouped by zone, selectable without the pointer. */
export function CameraList({ filters, selection, onSelect }: CameraListProps) {
  const zones = Object.keys(ZONE_LABELS) as Camera['zone'][]
  const selectedId = selection?.kind === 'camera' ? selection.id : null
  return (
    <SectionCard title={`Cameras (${DEMO_CAMERAS.length})`}>
      <div className="space-y-3">
        {zones.map((zone) => (
          <div key={zone}>
            <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{ZONE_LABELS[zone]}</p>
            <ul className="space-y-0.5">
              {DEMO_CAMERAS.filter((c) => c.zone === zone).map((c) => {
                const hidden = !filters.statuses[c.status]
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={c.id === selectedId}
                      onClick={() => onSelect({ kind: 'camera', id: c.id })}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
                        c.id === selectedId && 'bg-primary-subtle text-accent-foreground',
                        hidden && 'opacity-45',
                      )}
                    >
                      <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                        style={{ background: STATUS_META[c.status].fill, color: c.status === 'alert' ? '#140c00' : '#fff' }}
                      >
                        {c.number}
                      </span>
                      <span className="flex-1 truncate">{c.name}</span>
                      <StatusText status={c.status} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}

const StatusText = ({ status }: { status: CameraStatus }) => (
  <span className={cn('shrink-0 text-[11px]', STATUS_META[status].text)}>{STATUS_META[status].label}</span>
)

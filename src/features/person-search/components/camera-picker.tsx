import { Check, ChevronDown, Video } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { STATUS_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone } from '@/features/dashboard/types'
import { formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]

interface CameraPickerProps {
  value: string[]
  onChange: (ids: string[]) => void
}

/** Multi-select over the shared camera records. Empty selection = all cameras. */
export function CameraPicker({ value, onChange }: CameraPickerProps) {
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  const summary =
    value.length === 0 ? 'All 12 cameras' : value.length === 1 ? `${value[0]} · ${DEMO_CAMERAS.find((c) => c.id === value[0])?.name}` : `${value.length} cameras selected`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-between bg-background font-normal" aria-label={`Cameras: ${summary}`}>
          <span className="flex min-w-0 items-center gap-2">
            <Video className="text-muted-foreground" />
            <span className="truncate">{summary}</span>
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-xs font-medium">Cameras to search</span>
          <button type="button" className="text-xs text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" onClick={() => onChange([])} disabled={value.length === 0}>
            Select all
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto py-1" role="group" aria-label="Cameras">
          {ZONES.map((zone) => (
            <div key={zone}>
              <p className="px-3 pt-2 pb-1 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">{ZONE_LABELS[zone]}</p>
              {DEMO_CAMERAS.filter((c) => c.zone === zone).map((camera) => {
                const checked = value.includes(camera.id)
                return (
                  <button
                    key={camera.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(camera.id)}
                    className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded border',
                        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                      )}
                    >
                      {checked && <Check className="size-3" />}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">{camera.id}</span>
                    <span className="min-w-0 flex-1 truncate">{camera.name}</span>
                    {camera.status === 'offline' ? (
                      <span className="shrink-0 text-[10px] text-muted-foreground" title="Offline: footage is searchable up to its last frame">
                        until {camera.lastSeen ? formatShortTime(camera.lastSeen) : '—'}
                      </span>
                    ) : (
                      <span className={cn('size-1.5 shrink-0 rounded-full', STATUS_META[camera.status].dot)} />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

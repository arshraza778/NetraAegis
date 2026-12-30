import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Video } from 'lucide-react'

import { getCamera } from '@/features/dashboard/data/demo-data'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { VISIBILITY_META } from '../lib/search-engine'
import type { Sighting } from '../types'
import { ConfidenceMeter } from './confidence-meter'

const LONG_GAP_MIN = 60

function gapLabel(ms: number) {
  const min = Math.round(ms / 60_000)
  return min < 60 ? `+${min} min` : `+${Math.floor(min / 60)} h ${min % 60} min`
}

interface CrossCameraTimelineProps {
  sightings: Sighting[]
  inFilterIds: Set<string>
  selectedId: string
  confidenceOf: (s: Sighting) => number
  onSelect: (id: string) => void
}

/** Chronological appearances of one possible-match track across cameras. */
export function CrossCameraTimeline({ sightings, inFilterIds, selectedId, confidenceOf, onSelect }: CrossCameraTimelineProps) {
  return (
    <div className="space-y-4">
      {/* Camera sequence */}
      <ol className="flex flex-wrap items-center gap-1.5" aria-label="Camera sequence">
        {sightings.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              aria-label={`Step ${i + 1}: ${s.cameraId} at ${formatTime(s.timestamp)}`}
              className={cn(
                'flex flex-col items-start rounded-md border px-2 py-1 text-left transition-colors',
                s.id === selectedId ? 'border-primary bg-primary-subtle' : 'border-border bg-background hover:border-primary/40',
                !inFilterIds.has(s.id) && 'opacity-60',
              )}
            >
              <span className="font-mono text-[11px] font-medium">{s.cameraId}</span>
              <span className="font-mono text-[10px] text-muted-foreground tabular-nums">{formatTime(s.timestamp).slice(0, 5)}</span>
            </button>
            {i < sightings.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />}
          </li>
        ))}
      </ol>

      {/* Chronological list */}
      <ol className="relative space-y-0" aria-label="Chronological appearances">
        {sightings.map((s, i) => {
          const camera = getCamera(s.cameraId)
          const prev = sightings[i - 1]
          const gap = prev ? s.timestamp - prev.timestamp : 0
          const longGap = gap > LONG_GAP_MIN * 60_000
          const inFilter = inFilterIds.has(s.id)
          return (
            <li key={s.id} data-testid="timeline-entry" className="relative pl-7">
              {/* rail */}
              <span className={cn('absolute top-0 left-[9px] w-px bg-border', i === sightings.length - 1 ? 'h-4' : 'h-full', longGap && 'bg-[repeating-linear-gradient(to_bottom,var(--border)_0_4px,transparent_4px_8px)]')} aria-hidden />
              <span
                className={cn(
                  'absolute top-3 left-1 size-[11px] rounded-full ring-4 ring-card',
                  s.id === selectedId ? 'bg-primary' : inFilter ? 'bg-primary/60' : 'bg-muted-foreground/50',
                )}
                aria-hidden
              />
              {prev && (
                <p className={cn('pb-1 font-mono text-[10.5px]', longGap ? 'text-warning' : 'text-muted-foreground')}>
                  {gapLabel(gap)} {longGap && '· long gap: link is less certain'}
                </p>
              )}
              <div
                className={cn(
                  'mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border p-2.5 transition-colors',
                  s.id === selectedId ? 'border-primary/60 bg-primary-subtle/40' : 'border-border bg-background',
                )}
              >
                <button type="button" onClick={() => onSelect(s.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none">
                  <span className="w-[72px] shrink-0">
                    <span className="block font-mono text-xs font-medium tabular-nums">{formatTime(s.timestamp)}</span>
                    <span className="block text-[10px] text-muted-foreground">{formatDate(s.timestamp)}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm">
                      <span className="font-mono text-xs text-primary">{s.cameraId}</span> {camera?.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {camera?.location} · {VISIBILITY_META[s.visibility].label}
                      {!inFilter && ' · outside current filters'}
                    </span>
                  </span>
                </button>
                <ConfidenceMeter value={confidenceOf(s)} compact />
                <Link
                  to={`/cameras/${s.cameraId}`}
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label={`Open camera ${s.cameraId}`}
                >
                  <Video className="size-3.5" /> Open
                </Link>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <Clock className="mt-px size-3 shrink-0" />
        Appearances are grouped because the clothing looks similar (simulated). The sequence is a lead to check, not proof that one person made this journey.
      </p>
    </div>
  )
}

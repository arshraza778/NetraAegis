import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, Route, Video } from 'lucide-react'

import { getCamera } from '@/features/dashboard/data/demo-data'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { appearanceItems, itemLabel } from '../lib/appearance'
import { VISIBILITY_META } from '../lib/search-engine'
import type { SearchResult } from '../types'
import { ConfidenceMeter } from './confidence-meter'
import { PersonThumbnail } from './person-thumbnail'

interface ResultCardProps {
  result: SearchResult
  rank: number
  selected: boolean
  onSelect: () => void
}

export function ResultCard({ result: r, rank, selected, onSelect }: ResultCardProps) {
  const camera = getCamera(r.primary.cameraId)
  const cameras = new Set(r.subject.sightings.map((s) => s.cameraId)).size
  const matched = new Set(r.terms.filter((t) => t.score >= 0.5 && t.observed).map((t) => itemLabel(t.observed!)))

  return (
    <article
      data-testid="result-card"
      data-result-id={r.subject.id}
      aria-label={`Possible match ${rank}, ${Math.round(r.confidence * 100)}% visual similarity, ${camera?.name}`}
      aria-current={selected || undefined}
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors',
        selected ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/40',
      )}
    >
      <button type="button" onClick={onSelect} className="flex gap-3 p-3 text-left focus-visible:outline-none" aria-label={`Open possible match ${rank} details`}>
        <PersonThumbnail appearance={r.subject.appearance} sighting={r.primary} className="w-24 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-muted-foreground">Possible match #{rank}</span>
            <ConfidenceMeter value={r.confidence} compact />
          </div>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <span className="font-mono text-xs text-primary">{camera?.id}</span>
            <span className="truncate">{camera?.name}</span>
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3 shrink-0" />
            <span className="font-mono tabular-nums">{formatTime(r.primary.timestamp)}</span> · {formatDate(r.primary.timestamp)}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" /> <span className="truncate">{camera?.location}</span>
          </p>
          <div className="flex flex-wrap gap-1" aria-label="Appearance observations">
            {appearanceItems(r.subject.appearance).map((item) => {
              const label = itemLabel(item)
              return (
                <span
                  key={label}
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10.5px]',
                    matched.has(label) ? 'bg-primary-subtle text-accent-foreground' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {label}
                </span>
              )
            })}
          </div>
        </div>
      </button>
      <div className="mt-auto flex items-center gap-2 border-t border-border px-3 py-2 text-[11px]">
        <span
          className="flex min-w-0 items-center gap-1 truncate whitespace-nowrap text-muted-foreground"
          title={`${r.subject.sightings.length} appearances on ${cameras} cameras · ${VISIBILITY_META[r.primary.visibility].label}`}
        >
          <Route className="size-3.5 shrink-0" /> {r.subject.sightings.length} sightings · {cameras} cams
        </span>
        <Link
          to={`/cameras/${camera?.id}`}
          className="ml-auto flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={`Open camera ${camera?.id}`}
        >
          <Video className="size-3.5" /> Camera
        </Link>
        <button type="button" onClick={onSelect} className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-primary hover:bg-primary-subtle">
          Timeline <ArrowRight className="size-3.5" />
        </button>
      </div>
    </article>
  )
}

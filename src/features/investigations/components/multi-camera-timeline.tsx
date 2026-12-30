import { Link } from 'react-router-dom'
import { Route, Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate, formatTime } from '@/lib/format'

import type { Investigation } from '../types'
import { ConfidenceBar } from './badges'
import { EvidenceThumbnail } from './evidence-thumbnail'

/** Observations from every related camera in chronological order. */
export function MultiCameraTimeline({ investigation, onPreview }: { investigation: Investigation; onPreview: (evidenceId: string) => void }) {
  const evidenceById = new Map(investigation.evidence.map((e) => [e.id, e]))

  return (
    <section aria-label="Multi-camera timeline" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Route className="size-4 text-primary" /> Multi-camera timeline
      </h2>
      <p className="mt-0.5 mb-4 text-xs text-muted-foreground">
        {investigation.timeline.length} observations across {investigation.cameras.length} cameras, oldest first. Thumbnails are simulated placeholders.
      </p>

      <ol className="relative space-y-4 border-l border-border pl-5">
        {investigation.timeline.map((entry) => {
          const evidence = evidenceById.get(entry.evidenceId)
          return (
            <li key={entry.id} className="relative" data-testid="timeline-entry">
              <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary" aria-hidden />
              <div className="flex gap-3">
                {evidence && (
                  <button
                    type="button"
                    onClick={() => onPreview(evidence.id)}
                    aria-label={`Preview evidence ${evidence.id}`}
                    className="w-28 shrink-0 rounded-md outline-none transition-opacity hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-ring/50 @min-[700px]:w-36"
                  >
                    <EvidenceThumbnail evidence={evidence} />
                  </button>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <time className="font-mono font-medium tabular-nums" dateTime={new Date(entry.timestamp).toISOString()}>
                      {formatTime(entry.timestamp)}
                    </time>
                    <span className="text-muted-foreground">{formatDate(entry.timestamp)}</span>
                    <Badge variant="muted" className="font-mono">
                      {entry.cameraId}
                    </Badge>
                    <span className="text-muted-foreground">{entry.camera?.name ?? 'Unknown camera'}</span>
                    {entry.tracked && <Badge variant="subtle">Appearance track</Badge>}
                  </div>
                  <p className="text-sm">{entry.observation}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ConfidenceBar value={entry.confidence} compact />
                    <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                      <Link to={`/cameras/${entry.cameraId}`} aria-label={`Open camera ${entry.cameraId}`}>
                        <Video /> Open {entry.cameraId}
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Images, TriangleAlert, Video } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDate, formatTime } from '@/lib/format'

import type { Investigation } from '../types'
import { ConfidenceBar } from './badges'
import { EvidenceThumbnail } from './evidence-thumbnail'

export function EvidenceGallery({ investigation, onPreview }: { investigation: Investigation; onPreview: (evidenceId: string) => void }) {
  return (
    <section aria-label="Evidence gallery" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Images className="size-4 text-primary" /> Evidence gallery
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted-foreground">{investigation.evidence.length}</span>
      </h2>
      <p role="note" className="mt-2 mb-3 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
        <span>
          <span className="font-semibold">All evidence is a simulated placeholder.</span> These are drawn illustrations, not recordings, and they do not show real people.
        </span>
      </p>
      <ul className="grid grid-cols-1 gap-3 @min-[560px]:grid-cols-2 @min-[1000px]:grid-cols-3">
        {investigation.evidence.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onPreview(e.id)}
              className="group block w-full rounded-lg border border-border bg-background p-2 text-left outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              aria-label={`Open evidence ${e.id} from ${e.cameraId}`}
            >
              <EvidenceThumbnail evidence={e} />
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-medium">{e.id}</span>
                <span className="font-mono text-muted-foreground">{formatTime(e.timestamp)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">{e.camera?.name ?? e.cameraId} · {e.cameraId}</p>
              <p className="mt-1 line-clamp-2 text-xs text-foreground/90">{e.description}</p>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Expanded evidence preview with previous / next navigation. */
export function EvidencePreview({ investigation, evidenceId, onChange }: { investigation: Investigation; evidenceId: string | null; onChange: (id: string | null) => void }) {
  const list = investigation.evidence
  const index = list.findIndex((e) => e.id === evidenceId)
  const item = list[index]

  useEffect(() => {
    if (!item) return
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowRight' && index < list.length - 1) onChange(list[index + 1].id)
      if (ev.key === 'ArrowLeft' && index > 0) onChange(list[index - 1].id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, index, list, onChange])

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base">{item.id}</span>
                <span className="rounded bg-warning/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-black">SIMULATED PLACEHOLDER</span>
              </DialogTitle>
              <DialogDescription>
                Evidence {index + 1} of {list.length}. This is an illustration, not real footage.
              </DialogDescription>
            </DialogHeader>
            <EvidenceThumbnail evidence={item} large />
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Camera</dt>
              <dd>{item.camera?.name ?? 'Unknown'} <span className="font-mono text-xs text-muted-foreground">{item.cameraId}</span></dd>
              <dt className="text-muted-foreground">Timestamp</dt>
              <dd className="font-mono text-xs">{formatDate(item.timestamp)} · {formatTime(item.timestamp)}</dd>
              <dt className="text-muted-foreground">Description</dt>
              <dd>{item.description}</dd>
              <dt className="text-muted-foreground">Confidence</dt>
              <dd><ConfidenceBar value={item.confidence} /></dd>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={index === 0} onClick={() => onChange(list[index - 1].id)}>
                  <ChevronLeft /> Previous
                </Button>
                <Button variant="outline" size="sm" disabled={index === list.length - 1} onClick={() => onChange(list[index + 1].id)}>
                  Next <ChevronRight />
                </Button>
              </div>
              <Button asChild size="sm">
                <Link to={`/cameras/${item.cameraId}`}>
                  <Video /> Open {item.cameraId}
                </Link>
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

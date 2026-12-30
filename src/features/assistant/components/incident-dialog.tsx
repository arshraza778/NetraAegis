import { Link, useNavigate } from 'react-router-dom'
import { Check, Clock, FileSearch, MapPin, Sparkles, Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getCamera } from '@/features/dashboard/data/demo-data'
import { EVENT_META } from '@/features/dashboard/lib/presentation'
import { dashboardActions, useDashboard } from '@/features/dashboard/store'
import { formatRelative, formatShortTime } from '@/lib/format'
import { useNow } from '@/hooks/use-now'
import { StatusBadge } from '@/features/investigations/components/badges'
import { useInvestigations } from '@/features/investigations/lib/use-investigations'
import { investigationActions } from '@/features/investigations/store'

import { anomalyForCamera, getIncident, incidentLabel } from '../lib/incidents'

const SEVERITY_BADGE = { high: 'destructive', medium: 'warning', low: 'subtle', info: 'muted' } as const

/**
 * Incident details with a link to the incident's investigation workspace.
 * Acknowledgement here and in the workspace share the same alert record.
 */
export function IncidentDialog({ incidentId, onClose }: { incidentId: string | null; onClose: () => void }) {
  // Subscribe to events so acknowledgement updates live
  useDashboard((s) => s.events)
  const now = useNow(30_000)
  const navigate = useNavigate()
  const investigations = useInvestigations()
  const incident = incidentId ? getIncident(incidentId) : undefined
  const camera = getCamera(incident?.cameraId)
  const anomaly = anomalyForCamera(incident?.cameraId)
  const investigation = incident ? investigations.find((i) => i.seed.primaryEventId === incident.id) : undefined

  return (
    <Dialog open={incidentId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {!incident ? (
          <DialogHeader>
            <DialogTitle>Incident not found</DialogTitle>
            <DialogDescription>
              {incidentId ? `${incidentLabel(incidentId)} is no longer in the demo data.` : ''}
            </DialogDescription>
          </DialogHeader>
        ) : (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{incidentLabel(incident.id)}</span>
                <Badge variant={SEVERITY_BADGE[incident.severity]} className="capitalize">{incident.severity}</Badge>
                <Badge variant="muted">{EVENT_META[incident.type].label}</Badge>
              </div>
              <DialogTitle className="mt-1">{incident.title}</DialogTitle>
              <DialogDescription>{incident.description ?? 'No description recorded.'}</DialogDescription>
            </DialogHeader>

            <dl className="divide-y divide-border rounded-lg border border-border text-sm">
              <div className="flex items-center justify-between gap-4 px-3 py-2">
                <dt className="flex items-center gap-1.5 text-muted-foreground"><Clock className="size-3.5" /> Time</dt>
                <dd className="font-mono text-xs">{formatShortTime(incident.timestamp)} · {formatRelative(incident.timestamp, now)}</dd>
              </div>
              {camera && (
                <div className="flex items-center justify-between gap-4 px-3 py-2">
                  <dt className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-3.5" /> Location</dt>
                  <dd className="text-right text-xs">{camera.location}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 px-3 py-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="text-xs">
                  {incident.type !== 'alert' ? (
                    'Logged'
                  ) : incident.acknowledged ? (
                    <span className="flex items-center gap-1 text-success"><Check className="size-3.5" /> {incident.resolved ? 'Resolved' : 'Acknowledged'}</span>
                  ) : (
                    <span className="text-warning">Awaiting review</span>
                  )}
                </dd>
              </div>
            </dl>

            {anomaly && (
              <div className="rounded-lg border border-primary/20 bg-primary-subtle/60 p-3 text-xs">
                <p className="flex items-center gap-1.5 font-medium text-accent-foreground">
                  <Sparkles className="size-3.5" /> Related AI anomaly (simulated) · {Math.round(anomaly.confidence * 100)}%
                </p>
                <p className="mt-1 text-muted-foreground">{anomaly.title}: {anomaly.detail}</p>
              </div>
            )}

            <div className="rounded-lg border border-border p-3">
              <p className="flex items-center gap-1.5 text-sm font-medium"><FileSearch className="size-4 text-primary" /> Investigation</p>
              {investigation ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{investigation.id}</span>
                  <StatusBadge status={investigation.status} />
                  <span>{investigation.cameras.length} cameras · {investigation.evidence.length} simulated evidence items</span>
                </div>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">No investigation has been opened for this incident yet.</p>
              )}
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  const id = investigation?.id ?? investigationActions.ensureForEvent(incident)
                  if (id) navigate(`/investigations/${id}`)
                }}
              >
                {investigation ? 'Open investigation' : 'Start investigation'}
              </Button>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {incident.type === 'alert' && !incident.acknowledged && (
                <Button variant="outline" size="sm" onClick={() => dashboardActions.acknowledge(incident.id)}>
                  <Check /> Acknowledge
                </Button>
              )}
              {camera && (
                <Button asChild size="sm">
                  <Link to={`/cameras/${camera.id}`}>
                    <Video /> Open {camera.id} live view
                  </Link>
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

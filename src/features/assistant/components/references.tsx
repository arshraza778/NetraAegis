import { Link } from 'react-router-dom'
import { Siren, Video } from 'lucide-react'

import { getCamera } from '@/features/dashboard/data/demo-data'
import { SEVERITY_META, STATUS_META } from '@/features/dashboard/lib/presentation'
import { cn } from '@/lib/utils'

import { getIncident, incidentLabel } from '../lib/incidents'

/** Opens the camera's Live Cameras page. */
export function CameraReference({ cameraId }: { cameraId: string }) {
  const camera = getCamera(cameraId)
  if (!camera) return null
  return (
    <Link
      to={`/cameras/${camera.id}`}
      className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs transition-colors hover:border-primary/50 hover:bg-primary-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      aria-label={`Open camera ${camera.id}, ${camera.name}`}
    >
      <Video className="size-3.5 shrink-0 text-primary" />
      <span className="font-mono text-[11px]">{camera.id}</span>
      <span className="truncate text-muted-foreground">{camera.name}</span>
      <span className={cn('size-1.5 shrink-0 rounded-full', STATUS_META[camera.status].dot)} title={STATUS_META[camera.status].label} />
    </Link>
  )
}

/** Opens the incident details dialog. */
export function IncidentReference({ incidentId, onOpen }: { incidentId: string; onOpen: (id: string) => void }) {
  const incident = getIncident(incidentId)
  const severity = incident ? SEVERITY_META[incident.severity] : SEVERITY_META.info
  return (
    <button
      type="button"
      onClick={() => onOpen(incidentId)}
      className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-left text-xs transition-colors hover:border-primary/50 hover:bg-primary-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      aria-label={`Open incident ${incidentLabel(incidentId)}${incident ? `, ${incident.title}` : ''}`}
    >
      <Siren className="size-3.5 shrink-0 text-warning" />
      <span className="font-mono text-[11px]">{incidentLabel(incidentId)}</span>
      {incident && <span className="truncate text-muted-foreground">{incident.title}</span>}
      <span className={cn('size-1.5 shrink-0 rounded-full', severity.dot)} />
    </button>
  )
}

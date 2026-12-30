import { Link } from 'react-router-dom'
import { ArrowUpRight, DoorOpen, Info, MapPin, ShieldAlert, TriangleAlert } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getCameraHealth } from '@/features/cameras/data/camera-health'
import { HealthBadge } from '@/features/cameras/components/health-badge'
import { facingDirection } from '@/features/cameras/lib/presentation'
import { DEMO_CAMERAS, getCamera } from '@/features/dashboard/data/demo-data'
import { STATUS_META, ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera } from '@/features/dashboard/types'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

import { AREAS, CONNECTIONS, PORTALS } from '../data/layout'
import { areaOfCamera, camerasInArea, neighboursOf, portalsOfCamera, summariseCoverage } from '../lib/coverage'
import type { MapArea, Selection } from '../types'
import { SectionCard } from './section-card'
import { CameraSymbol, PortalSymbol, SymbolSwatch } from './symbols'

interface DetailsPanelProps {
  selection: Selection | null
  now: number
  onSelect: (selection: Selection | null) => void
}

const STATUS_BADGE = { online: 'success', alert: 'warning', offline: 'muted' } as const

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[13px]">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

function CameraButton({ camera, onSelect }: { camera: Camera; onSelect: DetailsPanelProps['onSelect'] }) {
  return (
    <button
      type="button"
      onClick={() => onSelect({ kind: 'camera', id: camera.id })}
      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <SymbolSwatch size={22}>
        <CameraSymbol status={camera.status} number={camera.number} />
      </SymbolSwatch>
      <span className="min-w-0 flex-1 truncate">{camera.name}</span>
      <span className={cn('shrink-0 text-[11px]', STATUS_META[camera.status].text)}>{STATUS_META[camera.status].label}</span>
    </button>
  )
}

export function DetailsPanel({ selection, now, onSelect }: DetailsPanelProps) {
  if (selection?.kind === 'camera') {
    const camera = getCamera(selection.id)
    if (camera) return <CameraDetails camera={camera} now={now} />
  }
  if (selection?.kind === 'area') {
    const area = AREAS.find((a) => a.id === selection.id)
    if (area) return <AreaDetails area={area} onSelect={onSelect} />
  }
  if (selection?.kind === 'portal') {
    const portal = PORTALS.find((p) => p.id === selection.id)
    if (portal) return <PortalDetails portalId={portal.id} onSelect={onSelect} />
  }
  return <Overview onSelect={onSelect} />
}

/* -------------------------------------------------------------------------- */

function CameraDetails({ camera, now }: { camera: Camera; now: number }) {
  const health = getCameraHealth(camera.id)
  const area = areaOfCamera(camera, AREAS)
  const portals = portalsOfCamera(camera.id, PORTALS)
  const meta = STATUS_META[camera.status]

  return (
    <SectionCard title="Selected camera">
      <div className="flex items-start gap-3">
        <SymbolSwatch size={36}>
          <CameraSymbol status={camera.status} number={camera.number} />
        </SymbolSwatch>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">{camera.name}</h3>
          <p className="font-mono text-[11px] text-muted-foreground">{camera.id}</p>
        </div>
        <Badge variant={STATUS_BADGE[camera.status]}>{meta.label}</Badge>
      </div>

      <dl className="mt-3 divide-y divide-border/60 border-t border-border">
        <Field label="Location">{camera.location}</Field>
        <Field label="Zone">
          {area ? area.label : ZONE_LABELS[camera.zone]}
          <span className="text-muted-foreground"> · {ZONE_LABELS[camera.zone]}</span>
        </Field>
        <Field label="Facing">{facingDirection(camera.map.heading)}</Field>
        <Field label="Stream">
          {camera.status === 'offline' ? 'No signal' : `${camera.resolution} · ${camera.fps} fps`}
        </Field>
        <Field label="In view">
          {camera.status === 'offline' ? '—' : `${camera.peopleInView} people · ${camera.vehiclesInView} vehicles`}
        </Field>
        <Field label="Health">
          <HealthBadge health={health} />
        </Field>
        {camera.status === 'offline' && camera.lastSeen && <Field label="Last seen">{formatRelative(camera.lastSeen, now)}</Field>}
        {portals.length > 0 && (
          <Field label="Covers">
            {portals.map((p) => p.label).join(', ')}
          </Field>
        )}
      </dl>

      {camera.status === 'alert' && (
        <p className="mt-3 flex items-start gap-2 rounded-md border border-warning/25 bg-warning/10 p-2.5 text-xs text-amber-300">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> This camera has an active simulated alert.
        </p>
      )}
      {camera.status === 'offline' && (
        <p className="mt-3 flex items-start gap-2 rounded-md border border-border bg-muted p-2.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" /> Not streaming — its coverage area is drawn dashed.
        </p>
      )}

      <Button asChild className="mt-3 w-full">
        <Link to={`/cameras/${camera.id}`} aria-label={`Open camera detail page for ${camera.name}`}>
          Open camera detail <ArrowUpRight />
        </Link>
      </Button>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Or click the selected marker again.</p>
      <DemoNote />
    </SectionCard>
  )
}

function AreaDetails({ area, onSelect }: { area: MapArea } & Omit<DetailsPanelProps, 'selection' | 'now'>) {
  const cameras = camerasInArea(area, DEMO_CAMERAS)
  const coverage = summariseCoverage(area, DEMO_CAMERAS)
  const neighbours = neighboursOf(area.id, CONNECTIONS, AREAS)
  const portals = PORTALS.filter((p) => cameras.some((c) => c.id === p.cameraId))

  return (
    <SectionCard title={area.restricted ? 'Selected restricted zone' : 'Selected zone'}>
      <div className="flex items-start gap-3">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', area.restricted ? 'bg-destructive/15 text-red-300' : 'bg-primary-subtle text-violet-300')}>
          {area.restricted ? <ShieldAlert className="size-4.5" /> : <MapPin className="size-4.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{area.label}</h3>
          <p className="text-[11px] text-muted-foreground">{ZONE_LABELS[area.category]}</p>
        </div>
        {area.restricted && <Badge variant="destructive">Restricted</Badge>}
      </div>
      {area.note && <p className="mt-2 text-xs text-muted-foreground">{area.note} <span className="italic">(simulated policy)</span></p>}

      <dl className="mt-3 divide-y divide-border/60 border-t border-border">
        <Field label="Cameras">{cameras.length}</Field>
        <Field label="Live coverage">
          {coverage.state === 'live' && <span className="text-success">{coverage.connected} of {coverage.total} streaming</span>}
          {coverage.state === 'gap' && <span className="text-amber-300">None — all cameras offline</span>}
          {coverage.state === 'none' && <span className="text-muted-foreground">No camera</span>}
        </Field>
        {portals.length > 0 && <Field label="Access points">{portals.map((p) => p.label).join(', ')}</Field>}
      </dl>

      {cameras.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Cameras in this zone</p>
          {cameras.map((c) => (
            <CameraButton key={c.id} camera={c} onSelect={onSelect} />
          ))}
        </div>
      )}

      {neighbours.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Connected to</p>
          <ul className="space-y-0.5">
            {neighbours.map(({ area: other, connection }) => (
              <li key={connection.id}>
                <button
                  type="button"
                  onClick={() => onSelect({ kind: 'area', id: other.id })}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="truncate">{other.label}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{connection.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <DemoNote />
    </SectionCard>
  )
}

function PortalDetails({ portalId, onSelect }: { portalId: string } & Omit<DetailsPanelProps, 'selection' | 'now'>) {
  const portal = PORTALS.find((p) => p.id === portalId)!
  const camera = getCamera(portal.cameraId)
  const entrance = portal.kind === 'entrance'
  return (
    <SectionCard title={entrance ? 'Selected entrance' : 'Selected exit'}>
      <div className="flex items-start gap-3">
        <SymbolSwatch size={36}>
          <PortalSymbol kind={portal.kind} />
        </SymbolSwatch>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{portal.label}</h3>
          <p className="text-[11px] text-muted-foreground">{entrance ? 'Entrance' : 'Exit'}</p>
        </div>
      </div>
      {camera && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Covered by</p>
          <CameraButton camera={camera} onSelect={onSelect} />
        </div>
      )}
      <DemoNote />
    </SectionCard>
  )
}

/** Shown when nothing is selected: a quick read on coverage plus how to use the map. */
function Overview({ onSelect }: Pick<DetailsPanelProps, 'onSelect'>) {
  const gaps = AREAS.filter((a) => summariseCoverage(a, DEMO_CAMERAS).state === 'gap')
  const withCameras = AREAS.filter((a) => summariseCoverage(a, DEMO_CAMERAS).state !== 'none')
  return (
    <SectionCard title="Details">
      <p className="flex items-start gap-2 text-[13px] text-muted-foreground">
        <DoorOpen className="mt-0.5 size-4 shrink-0 text-primary" />
        Select a camera, zone or entrance on the map to see its status and details. Select a camera again to open its page.
      </p>
      <dl className="mt-3 divide-y divide-border/60 border-t border-border">
        <Field label="Zones with live cameras">
          <span className="tabular-nums">{withCameras.length - gaps.length} of {AREAS.length}</span>
        </Field>
        <Field label="Restricted zones">
          <span className="tabular-nums">{AREAS.filter((a) => a.restricted).length}</span>
        </Field>
      </dl>
      {gaps.length > 0 && (
        <div className="mt-3 rounded-md border border-warning/25 bg-warning/10 p-2.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
            <TriangleAlert className="size-3.5" /> Coverage gap
          </p>
          {gaps.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelect({ kind: 'area', id: a.id })}
              className="mt-1 block text-left text-xs text-amber-200 underline-offset-2 hover:underline"
            >
              {a.label} — all cameras offline
            </button>
          ))}
        </div>
      )}
      <DemoNote />
    </SectionCard>
  )
}

function DemoNote() {
  return <p className="mt-3 text-[11px] text-muted-foreground">Simulated demo data.</p>
}

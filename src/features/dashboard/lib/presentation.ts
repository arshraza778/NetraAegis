import { KeyRound, ScanEye, Server, Siren, type LucideIcon } from 'lucide-react'

import type { CameraStatus, CameraZone, EventType, Severity } from '../types'

export const STATUS_META: Record<
  CameraStatus,
  { label: string; dot: string; text: string; fill: string }
> = {
  online: { label: 'Online', dot: 'bg-success', text: 'text-success', fill: 'var(--primary)' },
  alert: { label: 'Alert', dot: 'bg-warning', text: 'text-warning', fill: 'var(--warning)' },
  offline: {
    label: 'Offline',
    dot: 'bg-muted-foreground',
    text: 'text-muted-foreground',
    fill: 'var(--muted-foreground)',
  },
}

export const EVENT_META: Record<EventType, { label: string; icon: LucideIcon }> = {
  alert: { label: 'Alert', icon: Siren },
  detection: { label: 'AI detection', icon: ScanEye },
  access: { label: 'Access', icon: KeyRound },
  system: { label: 'System', icon: Server },
}

export const SEVERITY_META: Record<Severity, { label: string; chip: string; dot: string }> = {
  high: { label: 'High', chip: 'bg-destructive/15 text-red-300', dot: 'bg-destructive' },
  medium: { label: 'Medium', chip: 'bg-warning/15 text-amber-300', dot: 'bg-warning' },
  low: { label: 'Low', chip: 'bg-primary-subtle text-violet-300', dot: 'bg-primary' },
  info: { label: 'Info', chip: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
}

export const ZONE_LABELS: Record<CameraZone, string> = {
  entry: 'Gates',
  lobby: 'Tower lobbies',
  parking: 'Parking',
  amenity: 'Amenities',
  perimeter: 'Perimeter',
}

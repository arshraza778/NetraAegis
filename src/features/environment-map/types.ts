import type { CameraStatus, CameraZone } from '@/features/dashboard/types'

/** Schematic coordinate (SVG user units in a 400×280 canvas — not geographic). */
export interface Point {
  x: number
  y: number
}

export interface Rect extends Point {
  w: number
  h: number
}

/** A named region of the simulated layout. Cameras are matched to areas by position. */
export interface MapArea {
  id: string
  label: string
  /** Compact name for the map itself, where space is tight */
  shortLabel?: string
  /** Where the on-map label sits inside the area (default: top) */
  labelAnchor?: 'top' | 'bottom'
  /** Shared zone taxonomy used by the camera records (`camera.zone`) */
  category: CameraZone
  rect: Rect
  /** Simulated access policy — shown with a restricted-zone icon */
  restricted?: boolean
  note?: string
}

export type PortalKind = 'entrance' | 'exit'

/** An entrance or exit point. Linked to an existing camera by ID; never a camera record itself. */
export interface MapPortal extends Point {
  id: string
  label: string
  kind: PortalKind
  cameraId: string
}

export type ConnectionKind = 'vehicle' | 'pedestrian' | 'patrol'

/** A route between two areas (by area ID). `via` adds elbow points for a tidy path. */
export interface MapConnection {
  id: string
  from: string
  to: string
  kind: ConnectionKind
  label: string
  via?: Point[]
}

export type StructureKind = 'building' | 'water' | 'green' | 'parking' | 'ramp'

/** Purely decorative site-plan shapes. */
export interface MapStructure extends Rect {
  id: string
  label: string
  kind: StructureKind
}

export type LayerKey = 'cameras' | 'zones' | 'restricted' | 'coverage' | 'connections' | 'portals'

export interface MapFilters {
  layers: Record<LayerKey, boolean>
  statuses: Record<CameraStatus, boolean>
}

export type Selection =
  | { kind: 'camera'; id: string }
  | { kind: 'area'; id: string }
  | { kind: 'portal'; id: string }

export interface ViewState {
  /** 1 = whole layout */
  scale: number
  /** Centre of the visible window in canvas units */
  cx: number
  cy: number
}

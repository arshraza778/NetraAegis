import type { LucideIcon } from 'lucide-react'

export type CameraStatus = 'online' | 'alert' | 'offline'

export type CameraZone = 'entry' | 'lobby' | 'parking' | 'amenity' | 'perimeter'

/** A simulated detection drawn over a camera placeholder. Box values are percentages. */
export interface Detection {
  id: string
  label: string
  confidence: number
  box: [left: number, top: number, width: number, height: number]
  tone?: 'default' | 'alert'
}

export interface Camera {
  id: string
  /** 1-based position used on map markers and in the grid */
  number: number
  name: string
  location: string
  zone: CameraZone
  status: CameraStatus
  icon: LucideIcon
  resolution: '1080p' | '4K'
  fps: number
  /** Hue (0–360) used to tint the placeholder feed */
  hue: number
  /** Position on the society map (SVG viewBox 400×280) and facing direction in degrees */
  map: { x: number; y: number; heading: number }
  peopleInView: number
  vehiclesInView: number
  detections: Detection[]
  /** For offline cameras: when the last frame was received */
  lastSeen?: number
}

export type EventType = 'alert' | 'detection' | 'access' | 'system'

export type Severity = 'high' | 'medium' | 'low' | 'info'

export type DetectionCategory = 'people' | 'vehicles' | 'deliveries' | 'animals' | 'faces'

export interface ActivityEvent {
  id: string
  type: EventType
  severity: Severity
  title: string
  description?: string
  cameraId?: string
  timestamp: number
  /** Alerts only */
  acknowledged?: boolean
  /** Alerts only: when it was acknowledged (unset for seed alerts that start acknowledged) */
  acknowledgedAt?: number
  /** Alerts only: closed by an operator. A resolved alert is always also acknowledged. */
  resolved?: boolean
  resolvedAt?: number
  /** Detection events only — which counter it contributes to */
  category?: DetectionCategory
}

export type FeedFilter = 'all' | EventType

export type GridLayout = 2 | 3

export interface Anomaly {
  id: string
  title: string
  detail: string
  cameraId: string
  confidence: number
  severity: Severity
}

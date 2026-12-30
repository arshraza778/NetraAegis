import type { CameraZone } from '@/features/dashboard/types'

export type ClothingColor =
  | 'black'
  | 'white'
  | 'grey'
  | 'blue'
  | 'navy'
  | 'red'
  | 'maroon'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'brown'
  | 'khaki'
  | 'beige'

export type ClothingSlot = 'upper' | 'lower' | 'footwear' | 'accessory'

export interface ClothingItem {
  slot: ClothingSlot
  /** Canonical garment, e.g. "jacket", "jeans", "shoes", "backpack" */
  garment: string
  color?: ClothingColor
}

/** Appearance described by clothing only — never faces, bodies or identity traits. */
export interface Appearance {
  upper: ClothingItem
  lower: ClothingItem
  footwear: ClothingItem
  accessories: ClothingItem[]
}

export type Visibility = 'clear' | 'partial' | 'low-light' | 'back-view' | 'distant'

/** One simulated appearance of a subject on one camera. */
export interface Sighting {
  id: string
  cameraId: string
  timestamp: number
  /** How visually similar this appearance is to the subject's other appearances (0–1) */
  linkConfidence: number
  visibility: Visibility
  /** Horizontal position of the person in the frame, 0–1 (drives the thumbnail) */
  frameX: number
}

/** A simulated, anonymous appearance track. It is NOT a known person. */
export interface SimulatedSubject {
  id: string
  appearance: Appearance
  sightings: Sighting[]
}

export type SearchMethod = 'image' | 'description'

export type TimeRangePreset = '1h' | '6h' | '24h' | 'custom'

export interface SearchFilters {
  range: TimeRangePreset
  /** datetime-local strings, used when range is "custom" */
  from: string
  to: string
  /** Empty means all cameras */
  cameraIds: string[]
  zone: CameraZone | 'all'
  minConfidence: number
}

export interface UploadedImage {
  name: string
  /** Downscaled JPEG data URL — stays in this browser */
  dataUrl: string
  width: number
  height: number
}

/** The search that was actually submitted (filters stay live afterwards). */
export interface SubmittedQuery {
  id: string
  method: SearchMethod
  description: string
  image: UploadedImage | null
  ranAt: number
}

export interface TermMatch {
  /** Text the operator typed, e.g. "black jacket" */
  label: string
  item: ClothingItem
  /** 1 = full match, 0.5 = partial (similar colour / related garment), 0 = not seen */
  score: number
  observed?: ClothingItem
}

export interface SearchResult {
  subject: SimulatedSubject
  /** Best appearance inside the current filters */
  primary: Sighting
  /** Appearances inside the current filters, oldest first */
  inFilter: Sighting[]
  confidence: number
  /** Clothing similarity to the query before per-frame visibility adjustments (0–1) */
  matchScore: number
  terms: TermMatch[]
}

export interface SearchHistoryEntry {
  id: string
  createdAt: number
  method: SearchMethod
  description: string
  image: UploadedImage | null
  filters: SearchFilters
  resultCount: number
}

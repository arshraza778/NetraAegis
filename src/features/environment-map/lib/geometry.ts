import type { Camera } from '@/features/dashboard/types'

import { CANVAS } from '../data/layout'
import type { Point, Rect, ViewState } from '../types'

export const MIN_ZOOM = 1
export const MAX_ZOOM = 4
export const ZOOM_STEP = 1.35

export const FOV_HALF_ANGLE = 30

/**
 * Illustrative reach of a camera's coverage wedge in layout units. 4K cameras are
 * drawn with a longer reach than 1080p ones; this is a drawing convention, not a
 * measured range.
 */
export const coverageRadius = (camera: Pick<Camera, 'resolution'>) => (camera.resolution === '4K' ? 48 : 36)

const rad = (deg: number) => (deg * Math.PI) / 180

/** SVG path of a coverage wedge for a camera's map position and heading (0° = east, -90° = north). */
export function coveragePath({ x, y, heading }: Camera['map'], radius: number, halfAngle = FOV_HALF_ANGLE) {
  const a1 = rad(heading - halfAngle)
  const a2 = rad(heading + halfAngle)
  const p1 = { x: x + radius * Math.cos(a1), y: y + radius * Math.sin(a1) }
  const p2 = { x: x + radius * Math.cos(a2), y: y + radius * Math.sin(a2) }
  const f = (n: number) => Math.round(n * 100) / 100
  return `M ${x} ${y} L ${f(p1.x)} ${f(p1.y)} A ${radius} ${radius} 0 0 1 ${f(p2.x)} ${f(p2.y)} Z`
}

export const pointInRect = (p: Point, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h

export const rectCentre = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** The visible window (SVG viewBox) for a view state, kept inside the drawing. */
export function viewBoxFor(view: ViewState): Rect {
  const w = CANVAS.width / view.scale
  const h = CANVAS.height / view.scale
  return {
    x: clamp(view.cx - w / 2, 0, CANVAS.width - w),
    y: clamp(view.cy - h / 2, 0, CANVAS.height - h),
    w,
    h,
  }
}

/** Normalises a view so its scale is in range and its window stays within the drawing. */
export function clampView(view: ViewState): ViewState {
  const scale = clamp(view.scale, MIN_ZOOM, MAX_ZOOM)
  const box = viewBoxFor({ ...view, scale })
  return { scale, cx: box.x + box.w / 2, cy: box.y + box.h / 2 }
}

export const INITIAL_VIEW: ViewState = { scale: 1, cx: CANVAS.width / 2, cy: CANVAS.height / 2 }

/** Zooms by `factor` keeping the point (`anchor`, in canvas units) fixed on screen. */
export function zoomView(view: ViewState, factor: number, anchor?: Point): ViewState {
  const scale = clamp(view.scale * factor, MIN_ZOOM, MAX_ZOOM)
  if (scale === view.scale) return view
  if (!anchor) return clampView({ ...view, scale })
  const ratio = view.scale / scale
  return clampView({
    scale,
    cx: anchor.x - (anchor.x - view.cx) * ratio,
    cy: anchor.y - (anchor.y - view.cy) * ratio,
  })
}

/** Moves the view window by a delta in canvas units. */
export const panView = (view: ViewState, dx: number, dy: number): ViewState =>
  clampView({ ...view, cx: view.cx + dx, cy: view.cy + dy })

/** Centres the view on a point, keeping the current zoom. */
export const centreView = (view: ViewState, p: Point): ViewState => clampView({ ...view, cx: p.x, cy: p.y })

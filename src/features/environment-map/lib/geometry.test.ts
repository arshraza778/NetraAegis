import { describe, expect, it } from 'vitest'

import { CANVAS } from '../data/layout'
import {
  INITIAL_VIEW,
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
  centreView,
  coveragePath,
  coverageRadius,
  panView,
  viewBoxFor,
  zoomView,
} from './geometry'

describe('coverage wedges', () => {
  it('starts at the camera position and closes the shape', () => {
    const path = coveragePath({ x: 100, y: 50, heading: 0 }, 36)
    expect(path.startsWith('M 100 50 L ')).toBe(true)
    expect(path.endsWith(' Z')).toBe(true)
  })

  it('points the wedge along the heading (north = -90°)', () => {
    const north = coveragePath({ x: 100, y: 100, heading: -90 }, 40)
    const coords = [...north.matchAll(/L (-?[\d.]+) (-?[\d.]+)/g)][0]
    expect(Number(coords[2])).toBeLessThan(100) // up the screen
  })

  it('gives 4K cameras a longer illustrative reach than 1080p', () => {
    expect(coverageRadius({ resolution: '4K' })).toBeGreaterThan(coverageRadius({ resolution: '1080p' }))
  })
})

describe('zoom and pan', () => {
  it('shows the whole drawing at 100%', () => {
    expect(viewBoxFor(INITIAL_VIEW)).toEqual({ x: 0, y: 0, w: CANVAS.width, h: CANVAS.height })
  })

  it('clamps zoom between the minimum and maximum', () => {
    let v = INITIAL_VIEW
    for (let i = 0; i < 20; i++) v = zoomView(v, ZOOM_STEP)
    expect(v.scale).toBe(MAX_ZOOM)
    for (let i = 0; i < 30; i++) v = zoomView(v, 1 / ZOOM_STEP)
    expect(v.scale).toBe(MIN_ZOOM)
  })

  it('keeps the zoom anchor fixed on screen', () => {
    const anchor = { x: 300, y: 80 }
    const before = viewBoxFor(INITIAL_VIEW)
    const zoomed = zoomView(INITIAL_VIEW, 2, anchor)
    const after = viewBoxFor(zoomed)
    const fraction = (b: typeof before) => [(anchor.x - b.x) / b.w, (anchor.y - b.y) / b.h]
    expect(fraction(after)[0]).toBeCloseTo(fraction(before)[0], 5)
    expect(fraction(after)[1]).toBeCloseTo(fraction(before)[1], 5)
  })

  it('never lets the window leave the drawing', () => {
    const zoomed = zoomView(INITIAL_VIEW, 3)
    for (const [dx, dy] of [[9999, 9999], [-9999, -9999]]) {
      const box = viewBoxFor(panView(zoomed, dx, dy))
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.w).toBeLessThanOrEqual(CANVAS.width + 1e-9)
      expect(box.y + box.h).toBeLessThanOrEqual(CANVAS.height + 1e-9)
    }
  })

  it('centres on a point when zoomed in', () => {
    const v = centreView(zoomView(INITIAL_VIEW, 2), { x: 200, y: 140 })
    expect(v.cx).toBeCloseTo(200)
    expect(v.cy).toBeCloseTo(140)
  })
})

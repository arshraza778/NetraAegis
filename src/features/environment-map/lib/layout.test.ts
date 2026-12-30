import { describe, expect, it } from 'vitest'

import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'

import { AREAS, CANVAS, CONNECTIONS, PORTALS, STRUCTURES } from '../data/layout'
import { camerasInArea, areaOfCamera } from './coverage'
import { pointInRect } from './geometry'

const inCanvas = (x: number, y: number) => x >= 0 && y >= 0 && x <= CANVAS.width && y <= CANVAS.height

describe('simulated layout data', () => {
  it('uses the 12 existing demo cameras and does not redefine any', () => {
    expect(DEMO_CAMERAS).toHaveLength(12)
    for (const key of Object.keys(AREAS[0])) expect(['status', 'resolution', 'fps', 'icon']).not.toContain(key)
    for (const portal of PORTALS) expect(DEMO_CAMERAS.some((c) => c.id === portal.cameraId)).toBe(true)
  })

  it('keeps every camera inside the drawing and inside exactly one area', () => {
    for (const camera of DEMO_CAMERAS) {
      expect(inCanvas(camera.map.x, camera.map.y), camera.id).toBe(true)
      const matches = AREAS.filter((a) => pointInRect(camera.map, a.rect))
      expect(matches.map((a) => a.id), camera.id).toHaveLength(1)
    }
  })

  it('assigns each camera to an area of its own zone category', () => {
    for (const camera of DEMO_CAMERAS) expect(areaOfCamera(camera, AREAS)?.category, camera.id).toBe(camera.zone)
  })

  it('places every camera in some area, so all 12 are accounted for', () => {
    const total = AREAS.reduce((n, a) => n + camerasInArea(a, DEMO_CAMERAS).length, 0)
    expect(total).toBe(DEMO_CAMERAS.length)
  })

  it('has unique ids and non-overlapping areas', () => {
    for (const list of [AREAS, PORTALS, CONNECTIONS, STRUCTURES]) {
      expect(new Set(list.map((i) => i.id)).size).toBe(list.length)
    }
    for (const a of AREAS)
      for (const b of AREAS) {
        if (a === b) continue
        const overlap = a.rect.x < b.rect.x + b.rect.w && b.rect.x < a.rect.x + a.rect.w && a.rect.y < b.rect.y + b.rect.h && b.rect.y < a.rect.y + a.rect.h
        expect(overlap, `${a.id} vs ${b.id}`).toBe(false)
      }
  })

  it('keeps areas, structures and portals inside the drawing', () => {
    for (const r of [...AREAS.map((a) => a.rect), ...STRUCTURES]) {
      expect(inCanvas(r.x, r.y) && inCanvas(r.x + r.w, r.y + r.h)).toBe(true)
    }
    for (const p of PORTALS) expect(inCanvas(p.x, p.y), p.id).toBe(true)
  })

  it('connects only existing areas, with no self-links', () => {
    const ids = new Set(AREAS.map((a) => a.id))
    for (const c of CONNECTIONS) {
      expect(ids.has(c.from) && ids.has(c.to), c.id).toBe(true)
      expect(c.from).not.toBe(c.to)
    }
  })

  it('includes entrances, exits and restricted zones', () => {
    expect(PORTALS.some((p) => p.kind === 'entrance')).toBe(true)
    expect(PORTALS.some((p) => p.kind === 'exit')).toBe(true)
    expect(AREAS.some((a) => a.restricted)).toBe(true)
  })

  it('carries no geographic coordinate fields', () => {
    for (const item of [...AREAS, ...PORTALS, ...STRUCTURES]) {
      const keys = Object.keys(item)
      for (const forbidden of ['lat', 'lng', 'lon', 'latitude', 'longitude']) expect(keys).not.toContain(forbidden)
    }
  })
})

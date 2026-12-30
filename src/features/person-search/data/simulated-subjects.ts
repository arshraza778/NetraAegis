/**
 * ============================================================================
 *  SIMULATED DEMO DATA: anonymous appearance tracks for the Person Search demo.
 *  These are invented clothing profiles, NOT real people. No faces, names or
 *  identities exist anywhere in this data. Camera IDs refer to the shared
 *  records in features/dashboard/data/demo-data.ts and are never redefined.
 * ============================================================================
 */
import type { Appearance, ClothingItem, SimulatedSubject, Sighting, Visibility } from '../types'

const BASE = Date.now()
const minutesAgo = (m: number) => BASE - m * 60_000

const up = (color: ClothingItem['color'], garment: string): ClothingItem => ({ slot: 'upper', garment, color })
const low = (color: ClothingItem['color'], garment: string): ClothingItem => ({ slot: 'lower', garment, color })
const feet = (color: ClothingItem['color'], garment: string): ClothingItem => ({ slot: 'footwear', garment, color })
const acc = (color: ClothingItem['color'], garment: string): ClothingItem => ({ slot: 'accessory', garment, color })

type Step = [cameraId: string, minutesAgo: number, linkConfidence: number, visibility: Visibility, frameX?: number]

function subject(id: string, appearance: Appearance, steps: Step[]): SimulatedSubject {
  return {
    id,
    appearance,
    sightings: steps
      .map(([cameraId, m, linkConfidence, visibility, frameX], i) => ({
        id: `${id}-${i + 1}`,
        cameraId,
        timestamp: minutesAgo(m),
        linkConfidence,
        visibility,
        frameX: frameX ?? 0.3 + ((i * 0.23) % 0.45),
      }))
      .sort((a, b) => a.timestamp - b.timestamp),
  }
}

export const SIMULATED_SUBJECTS: SimulatedSubject[] = [
  subject(
    'trk-0142',
    { upper: up('black', 'jacket'), lower: low('blue', 'jeans'), footwear: feet('white', 'sneakers'), accessories: [acc('grey', 'backpack')] },
    [
      ['CAM-01', 52, 0.9, 'clear', 0.62],
      ['CAM-03', 47, 0.86, 'clear'],
      ['CAM-05', 39, 0.71, 'low-light'],
      ['CAM-06', 31, 0.82, 'partial'],
      ['CAM-02', 18, 0.77, 'back-view'],
    ],
  ),
  subject(
    'trk-0157',
    { upper: up('black', 'hoodie'), lower: low('black', 'trousers'), footwear: feet('white', 'sneakers'), accessories: [] },
    [
      ['CAM-02', 140, 0.84, 'clear'],
      ['CAM-12', 126, 0.62, 'distant'],
      ['CAM-06', 112, 0.74, 'partial'],
    ],
  ),
  subject(
    'trk-0163',
    { upper: up('navy', 'jacket'), lower: low('blue', 'jeans'), footwear: feet('brown', 'shoes'), accessories: [] },
    [
      ['CAM-04', 95, 0.88, 'clear'],
      ['CAM-07', 81, 0.8, 'clear'],
      ['CAM-08', 66, 0.69, 'distant'],
    ],
  ),
  subject(
    'trk-0171',
    { upper: up('red', 't-shirt'), lower: low('grey', 'shorts'), footwear: feet('black', 'sandals'), accessories: [acc('white', 'cap')] },
    [
      ['CAM-08', 44, 0.87, 'clear'],
      ['CAM-09', 36, 0.83, 'clear'],
      ['CAM-07', 27, 0.79, 'partial'],
    ],
  ),
  subject(
    'trk-0188',
    { upper: up('yellow', 'jacket'), lower: low('black', 'trousers'), footwear: feet('black', 'shoes'), accessories: [acc('yellow', 'bag')] },
    [
      ['CAM-01', 210, 0.91, 'clear'],
      ['CAM-10', 203, 0.85, 'clear'],
      ['CAM-02', 194, 0.88, 'clear'],
      ['CAM-01', 75, 0.89, 'clear', 0.4],
      ['CAM-04', 69, 0.82, 'clear'],
      ['CAM-02', 61, 0.86, 'back-view'],
    ],
  ),
  subject(
    'trk-0194',
    { upper: up('green', 'kurta'), lower: low('white', 'pyjama'), footwear: feet('brown', 'sandals'), accessories: [] },
    [
      ['CAM-10', 330, 0.86, 'clear'],
      ['CAM-07', 318, 0.8, 'clear'],
      ['CAM-09', 301, 0.73, 'distant'],
    ],
  ),
  subject(
    'trk-0203',
    { upper: up('grey', 'jacket'), lower: low('khaki', 'trousers'), footwear: feet('black', 'shoes'), accessories: [] },
    [
      ['CAM-05', 24, 0.83, 'low-light'],
      ['CAM-06', 15, 0.78, 'clear'],
      ['CAM-12', 6, 0.58, 'distant'],
    ],
  ),
  subject(
    'trk-0215',
    { upper: up('blue', 'uniform shirt'), lower: low('navy', 'trousers'), footwear: feet('black', 'boots'), accessories: [acc('black', 'cap')] },
    [
      // CAM-11 went offline 23 minutes ago — this appearance is from before that
      ['CAM-11', 70, 0.81, 'clear'],
      ['CAM-12', 58, 0.68, 'distant'],
      ['CAM-02', 49, 0.85, 'clear'],
      ['CAM-01', 12, 0.87, 'clear'],
    ],
  ),
  subject(
    'trk-0221',
    { upper: up('white', 'shirt'), lower: low('blue', 'jeans'), footwear: feet('white', 'sneakers'), accessories: [acc('black', 'backpack')] },
    [
      ['CAM-03', 170, 0.89, 'clear'],
      ['CAM-07', 158, 0.76, 'partial'],
      ['CAM-03', 120, 0.84, 'back-view'],
    ],
  ),
]

export const getSubject = (id: string | undefined) => SIMULATED_SUBJECTS.find((s) => s.id === id)

export const findSighting = (subjectId: string, sightingId: string): Sighting | undefined =>
  getSubject(subjectId)?.sightings.find((s) => s.id === sightingId)

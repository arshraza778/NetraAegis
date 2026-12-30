/**
 * SCRIPTED DEMO SEARCH. No face recognition, person identification, image
 * analysis or tracking happens here — results are produced by comparing typed
 * clothing keywords with the invented profiles in simulated-subjects.ts.
 */
import { getCamera } from '@/features/dashboard/data/demo-data'

import { SIMULATED_SUBJECTS } from '../data/simulated-subjects'
import type {
  Appearance,
  ClothingItem,
  SearchFilters,
  SearchResult,
  Sighting,
  SubmittedQuery,
  TermMatch,
  Visibility,
} from '../types'
import { appearanceItems, itemLabel, matchItem, parseDescription } from './appearance'

export const RANGE_HOURS = { '1h': 1, '6h': 6, '24h': 24 } as const

export const VISIBILITY_META: Record<Visibility, { label: string; penalty: number; note: string }> = {
  clear: { label: 'Clear view', penalty: 0, note: 'Full body visible in good light.' },
  partial: { label: 'Partly hidden', penalty: 0.08, note: 'Part of the body is hidden (vehicle, pillar or another person).' },
  'low-light': { label: 'Low light', penalty: 0.1, note: 'Dim lighting makes colours less reliable.' },
  'back-view': { label: 'Back view', penalty: 0.06, note: 'Seen from behind; front details are not visible.' },
  distant: { label: 'Distant', penalty: 0.12, note: 'Person is small in the frame; fine details are unreliable.' },
}

/** Hard ceiling: a clothing-based similarity score is never presented as certain. */
export const MAX_CONFIDENCE = 0.94

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * DEMO ONLY: the uploaded photo is NOT analysed. A scripted reference clothing
 * profile is chosen from the file's name and size so the demo is repeatable.
 */
export function simulatedImageProfile(image: { name: string; width: number; height: number }): Appearance {
  const subjects = SIMULATED_SUBJECTS
  return subjects[hash(`${image.name}:${image.width}x${image.height}`) % subjects.length].appearance
}

export function queryTerms(query: Pick<SubmittedQuery, 'method' | 'description' | 'image'>) {
  const parsed = parseDescription(query.description)
  const terms: { label: string; item: ClothingItem; source: 'image' | 'description' }[] = parsed.terms.map((t) => ({
    ...t,
    source: 'description',
  }))
  if (query.method === 'image' && query.image) {
    const profile = simulatedImageProfile(query.image)
    for (const item of appearanceItems(profile)) {
      // Typed details refine (override) the simulated photo profile for the same slot
      if (item.slot !== 'accessory' && terms.some((t) => t.item.slot === item.slot)) continue
      terms.push({ label: itemLabel(item), item, source: 'image' })
    }
  }
  return { terms, ignored: parsed.ignored }
}

export function timeWindow(filters: SearchFilters, now: number): [number, number] {
  if (filters.range === 'custom') {
    const from = filters.from ? new Date(filters.from).getTime() : 0
    const to = filters.to ? new Date(filters.to).getTime() + 59_999 : now
    return [Number.isNaN(from) ? 0 : from, Number.isNaN(to) ? now : to]
  }
  return [now - RANGE_HOURS[filters.range] * 3_600_000, now]
}

export function sightingInFilters(s: Sighting, filters: SearchFilters, window: [number, number]) {
  if (s.timestamp < window[0] || s.timestamp > window[1]) return false
  if (filters.cameraIds.length > 0 && !filters.cameraIds.includes(s.cameraId)) return false
  if (filters.zone !== 'all' && getCamera(s.cameraId)?.zone !== filters.zone) return false
  return true
}

export function sightingConfidence(matchScore: number, s: Sighting) {
  const raw = (0.3 + 0.62 * matchScore) * (0.55 + 0.45 * s.linkConfidence) - VISIBILITY_META[s.visibility].penalty
  return Math.max(0.05, Math.min(MAX_CONFIDENCE, Math.round(raw * 100) / 100))
}

export function runSearch(query: SubmittedQuery, filters: SearchFilters, now: number): SearchResult[] {
  const { terms } = queryTerms(query)
  if (terms.length === 0) return []
  const window = timeWindow(filters, now)
  const results: SearchResult[] = []

  for (const subject of SIMULATED_SUBJECTS) {
    const matches: TermMatch[] = terms.map((t) => ({ label: t.label, item: t.item, ...matchItem(t.item, subject.appearance) }))
    // Description terms weigh more than the (simulated) photo profile
    const weights = terms.map((t) => (t.source === 'description' ? 1.5 : 1))
    const matchScore = matches.reduce((sum, m, i) => sum + m.score * weights[i], 0) / weights.reduce((a, b) => a + b, 0)
    if (matchScore < 0.3) continue

    const inFilter = subject.sightings.filter((s) => sightingInFilters(s, filters, window))
    if (inFilter.length === 0) continue
    const scored = inFilter.map((s) => ({ s, c: sightingConfidence(matchScore, s) }))
    const best = scored.reduce((a, b) => (b.c > a.c ? b : a))
    if (best.c < filters.minConfidence) continue
    results.push({ subject, primary: best.s, inFilter, confidence: best.c, matchScore, terms: matches })
  }
  return results.sort((a, b) => b.confidence - a.confidence)
}

export const resultId = (r: SearchResult) => r.subject.id

/** How many other simulated profiles share this exact clothing item (lookalike risk). */
export function lookalikeCount(subjectId: string, item: ClothingItem) {
  return SIMULATED_SUBJECTS.filter((s) => s.id !== subjectId && matchItem(item, s.appearance).score >= 1).length
}

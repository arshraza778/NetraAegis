import { ENVIRONMENT_TYPES, PATTERN_TYPES, TIMELINE_TYPES } from './memory'
import type { MemoryTab, PatternKind, ReviewStatus } from '../types'

export const REVIEW_LABEL: Record<ReviewStatus, string> = { proposed: 'Proposed', approved: 'Approved', rejected: 'Rejected', corrected: 'Corrected' }
export const REVIEW_STATUSES = Object.keys(REVIEW_LABEL) as ReviewStatus[]
export const PATTERN_KIND_LABEL: Record<PatternKind, string> = { 'recurring-activity': 'Recurring activity', 'seeded-insight': 'Seeded insight' }

const ENV_LABEL: Record<string, string> = { zone: 'Zones', camera: 'Cameras', entrance: 'Entrances and exits', route: 'Routes', relationship: 'Relationships' }
const TIMELINE_LABEL: Record<string, string> = { evidence: 'First evidence', pattern: 'Pattern visible', insight: 'Seeded insight', coverage: 'Coverage lost', review: 'Operator decision' }

/** The memory types that make sense for each tab. */
export function typeOptions(tab: MemoryTab): { value: string; label: string }[] {
  if (tab === 'environment') return ENVIRONMENT_TYPES.map((t) => ({ value: t, label: ENV_LABEL[t] }))
  if (tab === 'patterns') return PATTERN_TYPES.map((t) => ({ value: t, label: PATTERN_KIND_LABEL[t] }))
  if (tab === 'timeline') return TIMELINE_TYPES.map((t) => ({ value: t, label: TIMELINE_LABEL[t] }))
  return []
}

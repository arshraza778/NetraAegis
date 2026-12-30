import { dashboardActions, dashboardStore } from '@/features/dashboard/store'
import type { ActivityEvent } from '@/features/dashboard/types'
import { incidentLabel, isIncident } from '@/features/assistant/lib/incidents'
import { createStore, useStore } from '@/lib/create-store'

import { SIMULATED_INVESTIGATIONS } from './data/simulated-investigations'
import { seedFromEvent } from './lib/from-event'
import { OPERATOR, OUTCOME_LABELS, STATUS_META } from './lib/presentation'
import { baseTimeOf, isAlertEvent, lookupEvent } from './lib/resolve'
import type { ActivityEntry, InvestigationRecord, InvestigationSeed, InvestigationStatus, ReviewOutcome } from './types'

/**
 * Management state for investigations (status, notes, review, audit trail).
 * Everything about cameras, alerts and events stays in the shared dashboard
 * store. Acknowledging an investigation acknowledges its linked alert there, so
 * the Overview, notifications and AI Assistant always agree.
 *
 * State is session-only, like the dashboard alerts it is tied to.
 */
interface InvestigationState {
  records: Record<string, InvestigationRecord>
  /** Cases opened from alerts that had no seeded investigation */
  generated: InvestigationSeed[]
}

const MIN = 60_000
let counter = 0
const entryId = () => `act-${Date.now()}-${(counter += 1)}`

function initialRecord(seed: InvestigationSeed): InvestigationRecord {
  const events = dashboardStore.getState().events
  const base = Math.min(baseTimeOf(seed, events), Date.now())
  const at = (minutes: number) => Math.min(base + minutes * MIN, Date.now())
  const { initial } = seed
  const activity: ActivityEntry[] = [{ id: entryId(), at: at(0.5), text: `Investigation opened from alert ${incidentLabel(seed.primaryEventId)} (simulated).` }]
  const primary = lookupEvent(events, seed.primaryEventId)
  const acknowledgedAt = !isAlertEvent(primary) && initial.status !== 'open' ? at(1) : undefined
  if (initial.status !== 'open') activity.push({ id: entryId(), at: at(2), text: `Status set to ${STATUS_META[initial.status].label}.` })
  if (initial.review !== 'not-requested') {
    activity.push({ id: entryId(), at: at(3), text: initial.review === 'pending' ? 'Marked for human review.' : 'Human review completed.' })
  }
  return {
    status: initial.status,
    acknowledgedAt,
    review: {
      state: initial.review,
      requestedAt: initial.review === 'not-requested' ? undefined : at(3),
      requestedBy: initial.review === 'not-requested' ? undefined : OPERATOR,
      reason: initial.reviewReason,
      completedAt: initial.review === 'reviewed' ? at(5) : undefined,
      outcome: initial.reviewOutcome,
      comment: initial.reviewComment,
    },
    notes: (initial.notes ?? []).map((n, i) => ({ id: `note-seed-${seed.id}-${i}`, text: n.text, author: n.author, createdAt: at(n.afterPrimary) })),
    activity: activity.sort((a, b) => a.at - b.at),
  }
}

export const investigationStore = createStore<InvestigationState>({
  records: Object.fromEntries(SIMULATED_INVESTIGATIONS.map((s) => [s.id, initialRecord(s)])),
  generated: [],
})

export const useInvestigationStore = <S,>(selector: (s: InvestigationState) => S) => useStore(investigationStore, selector)

const allSeeds = () => [...SIMULATED_INVESTIGATIONS, ...investigationStore.getState().generated]
export const getSeed = (id: string) => allSeeds().find((s) => s.id === id)
export const seedForEvent = (eventId: string) => allSeeds().find((s) => s.primaryEventId === eventId)

function patchRecord(id: string, update: (r: InvestigationRecord) => InvestigationRecord) {
  investigationStore.setState((s) => (s.records[id] ? { records: { ...s.records, [id]: update(s.records[id]) } } : {}))
}

const log = (r: InvestigationRecord, text: string): InvestigationRecord => ({
  ...r,
  activity: [...r.activity, { id: entryId(), at: Date.now(), text }],
})

/** Acknowledges the case; for alerts this is the shared dashboard acknowledgement. Returns true if it changed anything. */
function acknowledgeRecord(seed: InvestigationSeed, record: InvestigationRecord): { record: InvestigationRecord; changed: boolean } {
  const primary = lookupEvent(dashboardStore.getState().events, seed.primaryEventId)
  let changed = false
  if (isAlertEvent(primary)) {
    if (!primary?.acknowledged) {
      dashboardActions.acknowledge(primary!.id)
      changed = true
    }
  } else if (record.acknowledgedAt === undefined) {
    changed = true
  }
  return { record: changed ? { ...record, acknowledgedAt: record.acknowledgedAt ?? Date.now() } : record, changed }
}

export const investigationActions = {
  acknowledge(id: string) {
    const seed = getSeed(id)
    if (!seed) return
    patchRecord(id, (r) => {
      const result = acknowledgeRecord(seed, r)
      return result.changed ? log(result.record, `Acknowledged by ${OPERATOR}.${isAlertEvent(lookupEvent(dashboardStore.getState().events, seed.primaryEventId)) ? ' Linked alert acknowledged.' : ''}`) : r
    })
  },

  /** Moving to Under Review or Resolved also acknowledges the case, so alerts never show "awaiting review" while being worked. */
  setStatus(id: string, status: InvestigationStatus) {
    const seed = getSeed(id)
    if (!seed) return
    patchRecord(id, (r) => {
      if (r.status === status) return r
      // Keep the linked alert's lifecycle in step: leaving Resolved reopens it, entering Resolved closes it.
      const alert = lookupEvent(dashboardStore.getState().events, seed.primaryEventId)
      if (isAlertEvent(alert) && r.status === 'resolved') dashboardActions.reopen(alert!.id)
      let next: InvestigationRecord = { ...r, status }
      let suffix = ''
      if (status !== 'open') {
        const result = acknowledgeRecord(seed, next)
        next = result.record
        if (result.changed) suffix = ' Case acknowledged.'
      }
      if (status === 'resolved' && isAlertEvent(alert)) {
        dashboardActions.resolve(alert!.id)
        suffix += ' Linked alert resolved.'
      }
      return log(next, `Status changed from ${STATUS_META[r.status].label} to ${STATUS_META[status].label} by ${OPERATOR}.${suffix}`)
    })
  },

  addNote(id: string, text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    patchRecord(id, (r) =>
      log({ ...r, notes: [...r.notes, { id: `note-${Date.now()}-${(counter += 1)}`, text: trimmed, author: OPERATOR, createdAt: Date.now() }] }, 'Note added.'),
    )
  },

  requestReview(id: string, reason: string) {
    patchRecord(id, (r) =>
      r.review.state === 'pending'
        ? r
        : log({ ...r, review: { state: 'pending', requestedAt: Date.now(), requestedBy: OPERATOR, reason: reason.trim() || undefined } }, 'Marked for human review.'),
    )
  },

  completeReview(id: string, outcome: ReviewOutcome, comment: string) {
    patchRecord(id, (r) =>
      r.review.state !== 'pending'
        ? r
        : log({ ...r, review: { ...r.review, state: 'reviewed', completedAt: Date.now(), outcome, comment: comment.trim() || undefined } }, `Human review completed: ${OUTCOME_LABELS[outcome]}.`),
    )
  },

  /** Returns the investigation id for an incident event, opening a simulated case if none exists yet. */
  ensureForEvent(event: ActivityEvent): string | undefined {
    if (!isIncident(event)) return undefined
    const existing = seedForEvent(event.id)
    if (existing) return existing.id
    const seed = seedFromEvent(event, dashboardStore.getState().events)
    investigationStore.setState((s) => ({
      generated: [...s.generated, seed],
      records: { ...s.records, [seed.id]: initialRecord(seed) },
    }))
    return seed.id
  },
}

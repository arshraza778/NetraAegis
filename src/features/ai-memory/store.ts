import { createStore, useStore } from '@/lib/create-store'

import type { AuditEntry, Correction, Pattern, ReviewAction, ReviewRecord } from './types'

/**
 * Operator review of proposed patterns. This store is the ONLY thing the AI Memory page
 * writes to, and it holds nothing but review decisions. It does not import or call any
 * store or action that can change events, alerts, investigations, cameras, the map layout
 * or any policy (a test enforces this). Decisions last for the browser session.
 */
export const AUTHORISE_PHRASE = 'AUTHORISE'
export const MIN_REASON_LENGTH = 10

export interface Authorisation {
  /** The operator ticked "I am authorised to make security-relevant decisions" */
  confirmed: boolean
  /** They typed AUTHORISE */
  phrase: string
  /** Why, in their own words */
  reason: string
}

export type DecisionError = 'authorisation-required' | 'authorisation-invalid' | 'correction-incomplete'
export type DecisionResult = { ok: true } | { ok: false; error: DecisionError }

interface ReviewState {
  reviews: Record<string, ReviewRecord>
  audit: AuditEntry[]
}

export const memoryReviewStore = createStore<ReviewState>({ reviews: {}, audit: [] })
export const useMemoryReviews = () => useStore(memoryReviewStore, (s) => s)

export function isValidAuthorisation(a: Authorisation | undefined): a is Authorisation {
  return Boolean(a && a.confirmed === true && a.phrase === AUTHORISE_PHRASE && a.reason.trim().length >= MIN_REASON_LENGTH)
}

let counter = 0

export const memoryReviewActions = {
  /**
   * Records an operator decision on a pattern. Security-relevant patterns refuse every
   * decision (including undoing one) unless an explicit, valid authorisation is supplied.
   * The pattern itself, its evidence and every other record stay untouched.
   */
  decide(
    pattern: Pattern,
    action: ReviewAction,
    input: { note?: string; correction?: Correction; authorisation?: Authorisation } = {},
  ): DecisionResult {
    const relevant = pattern.securityRelevance.relevant
    if (relevant && input.authorisation === undefined) return { ok: false, error: 'authorisation-required' }
    if (relevant && !isValidAuthorisation(input.authorisation)) return { ok: false, error: 'authorisation-invalid' }

    let correction: Correction | undefined
    if (action === 'correct') {
      const title = input.correction?.title.trim() ?? ''
      const statement = input.correction?.statement.trim() ?? ''
      if (!title || statement.length < 5) return { ok: false, error: 'correction-incomplete' }
      correction = { title, statement }
    }

    const at = Date.now()
    const authorised = relevant
    const note = input.note?.trim() || undefined
    const authorisationReason = relevant ? input.authorisation?.reason.trim() : undefined
    const entry: AuditEntry = {
      id: `rev-${at}-${(counter += 1)}`,
      patternId: pattern.id,
      patternTitle: correction?.title ?? pattern.title,
      action,
      at,
      note,
      authorised,
      authorisationReason,
      cameraId: pattern.cameraId,
      zone: pattern.zone,
    }
    memoryReviewStore.setState((s) => {
      const reviews = { ...s.reviews }
      if (action === 'reset') delete reviews[pattern.id]
      else {
        reviews[pattern.id] = {
          status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'corrected',
          decidedAt: at,
          note,
          correction,
          authorised,
          authorisationReason,
        }
      }
      return { reviews, audit: [...s.audit, entry] }
    })
    return { ok: true }
  },
}

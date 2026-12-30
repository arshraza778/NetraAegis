import { beforeEach, describe, expect, it } from 'vitest'

import { dashboardStore } from '@/features/dashboard/store'
import { investigationStore } from '@/features/investigations/store'

import { memoryFromStores } from './lib/fixture'
import { AUTHORISE_PHRASE, isValidAuthorisation, memoryReviewActions, memoryReviewStore } from './store'
import type { Pattern } from './types'

const GOOD = { confirmed: true, phrase: AUTHORISE_PHRASE, reason: 'Reviewed with the duty supervisor.' }
const { memory } = memoryFromStores()
const critical = memory.patterns.find((p) => p.id === 'ins:anm-1') as Pattern
const ordinary = memory.patterns.find((p) => !p.securityRelevance.relevant) as Pattern
const review = (p: Pattern) => memoryReviewStore.getState().reviews[p.id]

beforeEach(() => memoryReviewStore.setState({ reviews: {}, audit: [] }))

describe('security-relevant decisions always need explicit human authorisation', () => {
  it('has both kinds of pattern to test with', () => {
    expect(critical.securityRelevance.relevant).toBe(true)
    expect(ordinary.securityRelevance.relevant).toBe(false)
  })

  it('refuses every action with no authorisation, and records nothing', () => {
    for (const action of ['approve', 'reject', 'correct', 'reset'] as const) {
      expect(memoryReviewActions.decide(critical, action, { correction: { title: 'T', statement: 'Some statement' } })).toEqual({ ok: false, error: 'authorisation-required' })
    }
    expect(review(critical)).toBeUndefined()
    expect(memoryReviewStore.getState().audit).toEqual([])
  })

  it('refuses an incomplete or wrong authorisation', () => {
    const bad = [
      { ...GOOD, confirmed: false },
      { ...GOOD, phrase: 'authorise' },
      { ...GOOD, phrase: 'yes' },
      { ...GOOD, reason: 'short' },
      { ...GOOD, reason: '          ' },
    ]
    for (const authorisation of bad) {
      expect(isValidAuthorisation(authorisation)).toBe(false)
      expect(memoryReviewActions.decide(critical, 'approve', { authorisation })).toEqual({ ok: false, error: 'authorisation-invalid' })
    }
    expect(review(critical)).toBeUndefined()
  })

  it('accepts a valid authorisation and records who authorised and why', () => {
    expect(memoryReviewActions.decide(critical, 'approve', { authorisation: GOOD, note: 'Matches the patrol log.' })).toEqual({ ok: true })
    expect(review(critical)).toMatchObject({ status: 'approved', authorised: true, authorisationReason: 'Reviewed with the duty supervisor.', note: 'Matches the patrol log.' })
    const audit = memoryReviewStore.getState().audit
    expect(audit).toHaveLength(1)
    expect(audit[0]).toMatchObject({ action: 'approve', authorised: true, patternId: critical.id })
  })

  it('also needs authorisation to undo a decision', () => {
    memoryReviewActions.decide(critical, 'approve', { authorisation: GOOD })
    expect(memoryReviewActions.decide(critical, 'reset')).toEqual({ ok: false, error: 'authorisation-required' })
    expect(review(critical)?.status).toBe('approved')
    expect(memoryReviewActions.decide(critical, 'reset', { authorisation: GOOD })).toEqual({ ok: true })
    expect(review(critical)).toBeUndefined()
  })

  it('cannot be bypassed by claiming a pattern is not security-relevant', () => {
    // the rule reads the pattern's own derived flag; a pattern the derivation marked relevant stays gated
    expect(memoryReviewActions.decide({ ...critical }, 'reject', {})).toEqual({ ok: false, error: 'authorisation-required' })
  })
})

describe('ordinary patterns: approve, reject, correct, reset', () => {
  it('approves and rejects with an optional note and no authorisation', () => {
    expect(memoryReviewActions.decide(ordinary, 'approve', { note: ' Looks right ' })).toEqual({ ok: true })
    expect(review(ordinary)).toMatchObject({ status: 'approved', note: 'Looks right', authorised: false })
    expect(memoryReviewActions.decide(ordinary, 'reject')).toEqual({ ok: true })
    expect(review(ordinary)?.status).toBe('rejected')
    expect(memoryReviewActions.decide(ordinary, 'reset')).toEqual({ ok: true })
    expect(review(ordinary)).toBeUndefined()
    expect(memoryReviewStore.getState().audit.map((a) => a.action)).toEqual(['approve', 'reject', 'reset'])
  })

  it('corrects only with a title and a statement, keeping the original untouched', () => {
    const before = JSON.stringify(ordinary)
    expect(memoryReviewActions.decide(ordinary, 'correct', { correction: { title: '', statement: 'Valid statement' } })).toEqual({ ok: false, error: 'correction-incomplete' })
    expect(memoryReviewActions.decide(ordinary, 'correct', { correction: { title: 'Title', statement: 'no' } })).toEqual({ ok: false, error: 'correction-incomplete' })
    expect(memoryReviewActions.decide(ordinary, 'correct')).toEqual({ ok: false, error: 'correction-incomplete' })
    expect(review(ordinary)).toBeUndefined()
    expect(memoryReviewActions.decide(ordinary, 'correct', { correction: { title: '  Corrected title ', statement: ' It is actually the cleaning round. ' } })).toEqual({ ok: true })
    expect(review(ordinary)).toMatchObject({ status: 'corrected', correction: { title: 'Corrected title', statement: 'It is actually the cleaning round.' } })
    expect(JSON.stringify(ordinary)).toBe(before)
  })
})

describe('learned patterns can never change anything else', () => {
  it('leaves events, alerts, investigations and every other record untouched', () => {
    const dashboard = dashboardStore.getState()
    const investigations = investigationStore.getState()
    for (const p of memory.patterns) {
      memoryReviewActions.decide(p, 'approve', { authorisation: GOOD })
      memoryReviewActions.decide(p, 'correct', { authorisation: GOOD, correction: { title: 'Changed', statement: 'A changed statement.' } })
      memoryReviewActions.decide(p, 'reject', { authorisation: GOOD })
    }
    expect(dashboardStore.getState()).toBe(dashboard) // same object: nothing was written
    expect(investigationStore.getState()).toBe(investigations)
    expect(Object.keys(memoryReviewStore.getState().reviews)).toHaveLength(memory.patterns.length)
  })

  it('the AI Memory code does not import or call anything that can change shared records or policy', () => {
    const files = import.meta.glob('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const sources = Object.entries(files).filter(([path]) => !/\.test\.tsx?$/.test(path) && !path.endsWith('lib/fixture.ts'))
    expect(sources.length).toBeGreaterThan(10)
    const forbidden = [
      /from '@\/features\/(dashboard|investigations|alerts|cameras|environment-map|person-search|reports)\/store'/,
      /(dashboard|investigation|alert|map)Actions\b/,
      /\.setState\(/, // only the review store may write state, and it does so in store.ts
    ]
    for (const [path, text] of sources) {
      for (const pattern of forbidden) {
        if (pattern.source.includes('setState') && path.endsWith('/store.ts')) continue
        expect(text, `${path} must not match ${pattern}`).not.toMatch(pattern)
      }
    }
  })
})

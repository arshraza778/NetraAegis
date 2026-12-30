import type { MapArea } from '@/features/environment-map/types'

import type { PolicyItem } from '../types'

/**
 * Security Policy Memory: what the simulated platform already enforces or states.
 *
 * This is a read-only register assembled from existing records and existing app
 * behaviour. It is deliberately separate from Environmental Memory and from learned
 * patterns: no function in this feature writes to it, and a test fails if the
 * AI Memory code imports anything that can change alerts, investigations, events or
 * the map layout.
 */
const OPERATOR_SAFEGUARDS: readonly PolicyItem[] = Object.freeze([
  {
    id: 'policy:alerts-operator-only',
    group: 'operator-safeguard',
    title: 'Alerts change only through an operator',
    statement: 'An alert stays Active until an operator acknowledges it, and is resolved or reopened only by an operator action (or by the operator changing its investigation).',
    source: 'Alerts page, Overview and notification bell',
    enforcedBy: 'Alert actions in the dashboard store are called only from operator controls',
  },
  {
    id: 'policy:case-status-confirmation',
    group: 'operator-safeguard',
    title: 'Investigation status changes need confirmation',
    statement: 'Moving an investigation between Open, Under Review and Resolved asks the operator to confirm first.',
    source: 'Investigations',
    enforcedBy: 'Confirmation dialog before the status is changed',
  },
  {
    id: 'policy:human-next-steps',
    group: 'operator-safeguard',
    title: 'AI suggestions are advice for a human operator',
    statement: 'Investigation summaries list “next steps for a human operator”. The platform takes none of them on its own.',
    source: 'Investigations report',
    enforcedBy: 'Suggestions are text only; there is no automated action behind them',
  },
  {
    id: 'policy:no-identification',
    group: 'operator-safeguard',
    title: 'Appearance matching never identifies a person',
    statement: 'Similarity scores are simulated and capped below 100%. Clothing similarity never identifies a person.',
    source: 'Person Search',
    enforcedBy: 'Wording and score cap in the Person Search page',
  },
  {
    id: 'policy:assistant-scripted',
    group: 'operator-safeguard',
    title: 'The assistant is scripted and read-only',
    statement: 'The AI Assistant is a scripted demo with no AI model and no external API. It never creates cameras or incidents of its own; every reference points at an existing record.',
    source: 'AI Assistant',
    enforcedBy: 'Scripted response engine over existing records',
  },
])

/** Restricted-zone designations come straight from the simulated layout's `restricted` flag. */
export function buildPolicyRegister(areas: readonly MapArea[]): { restrictedZones: PolicyItem[]; safeguards: readonly PolicyItem[] } {
  const restrictedZones: PolicyItem[] = areas
    .filter((a) => a.restricted)
    .map((a) => ({
      id: `policy:restricted:${a.id}`,
      group: 'restricted-zone' as const,
      title: `${a.label} is a restricted zone`,
      statement: a.note ?? 'Marked restricted in the simulated layout.',
      source: 'Simulated environment layout (access policy)',
      enforcedBy: 'Shown on the Environment Map as a restricted zone',
    }))
  return { restrictedZones, safeguards: OPERATOR_SAFEGUARDS }
}

/** What learned patterns may and may not do. Shown on the Security Policy tab. */
export const PATTERN_LIMITS = Object.freeze({
  may: [
    'Be reviewed, approved, rejected or corrected by an operator as memory.',
    'Point an operator at existing events, cameras and investigations.',
  ],
  mayNot: [
    'Grant, remove or change anyone’s access or permissions.',
    'Change an alert rule, severity, threshold or notification.',
    'Change a restricted zone or any item in this policy register.',
    'Approve, resolve or acknowledge anything on their own.',
  ],
})

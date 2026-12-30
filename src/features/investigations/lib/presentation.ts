import { CheckCheck, CircleDot, Eye, ShieldQuestion, UserCheck, type LucideIcon } from 'lucide-react'

import type { InvestigationSeverity, InvestigationStatus, ReviewOutcome, ReviewState } from '../types'

export const OPERATOR = 'Operator (demo)'

export const SEVERITY_ORDER: InvestigationSeverity[] = ['critical', 'high', 'medium', 'low']
export const STATUS_ORDER: InvestigationStatus[] = ['open', 'under-review', 'resolved']

export const SEVERITY_META: Record<InvestigationSeverity, { label: string; variant: 'destructive' | 'warning' | 'subtle' | 'muted'; dot: string; rank: number; chip: string }> = {
  critical: { label: 'Critical', variant: 'destructive', dot: 'bg-destructive', rank: 0, chip: 'border-destructive/50 bg-destructive text-white' },
  high: { label: 'High', variant: 'destructive', dot: 'bg-red-400', rank: 1, chip: 'border-destructive/30 bg-destructive/15 text-red-300' },
  medium: { label: 'Medium', variant: 'warning', dot: 'bg-warning', rank: 2, chip: 'border-warning/30 bg-warning/15 text-amber-300' },
  low: { label: 'Low', variant: 'subtle', dot: 'bg-primary', rank: 3, chip: 'border-primary/25 bg-primary-subtle text-accent-foreground' },
}

export const STATUS_META: Record<InvestigationStatus, { label: string; variant: 'info' | 'subtle' | 'success'; icon: LucideIcon; hint: string }> = {
  open: { label: 'Open', variant: 'info', icon: CircleDot, hint: 'Not yet picked up by an operator.' },
  'under-review': { label: 'Under Review', variant: 'subtle', icon: Eye, hint: 'An operator is working on it.' },
  resolved: { label: 'Resolved', variant: 'success', icon: CheckCheck, hint: 'Closed. It can be reopened.' },
}

export const REVIEW_META: Record<ReviewState, { label: string; variant: 'muted' | 'warning' | 'success'; icon: LucideIcon }> = {
  'not-requested': { label: 'Not requested', variant: 'muted', icon: ShieldQuestion },
  pending: { label: 'Awaiting review', variant: 'warning', icon: UserCheck },
  reviewed: { label: 'Reviewed', variant: 'success', icon: CheckCheck },
}

export const OUTCOME_LABELS: Record<ReviewOutcome, string> = {
  supported: 'AI summary supported by the footage',
  'not-supported': 'AI summary not supported by the footage',
  inconclusive: 'Inconclusive',
}

/** Confidence wording: how sure the (simulated) system is, never a statement about a person. */
export function confidenceLevel(c: number) {
  if (c >= 0.8) return { label: 'High', text: 'text-success', bar: 'bg-success' }
  if (c >= 0.6) return { label: 'Medium', text: 'text-warning', bar: 'bg-warning' }
  return { label: 'Low', text: 'text-destructive', bar: 'bg-destructive' }
}

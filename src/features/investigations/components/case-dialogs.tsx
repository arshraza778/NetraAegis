import { useState } from 'react'

import { incidentLabel } from '@/features/assistant/lib/incidents'
import { cn } from '@/lib/utils'

import { OUTCOME_LABELS, STATUS_META } from '../lib/presentation'
import { investigationActions } from '../store'
import type { Investigation, InvestigationStatus, ReviewOutcome } from '../types'
import { ConfirmDialog } from './confirm-dialog'

export type PendingAction =
  | { kind: 'acknowledge' }
  | { kind: 'status'; to: InvestigationStatus }
  | { kind: 'request-review' }
  | { kind: 'complete-review' }

const fieldClass =
  'w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40'

const OUTCOMES = Object.keys(OUTCOME_LABELS) as ReviewOutcome[]

/** Confirmation steps for acknowledge, status change and human review actions. */
export function CaseDialogs({ investigation: inv, pending, onClose }: { investigation: Investigation; pending: PendingAction | null; onClose: () => void }) {
  const [text, setText] = useState('')
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null)

  const close = () => {
    setText('')
    setOutcome(null)
    onClose()
  }
  const isAlert = inv.primaryEvent?.type === 'alert'
  const alertLabel = inv.primaryEvent ? incidentLabel(inv.primaryEvent.id) : ''
  const ackEffect = isAlert
    ? `This also acknowledges alert ${alertLabel}, so the Overview, notifications and AI Assistant will show it as acknowledged.`
    : 'This records that an operator has seen the case.'

  if (pending?.kind === 'acknowledge') {
    return (
      <ConfirmDialog
        open
        title={`Acknowledge ${inv.id}?`}
        description={ackEffect}
        confirmLabel="Acknowledge"
        onCancel={close}
        onConfirm={() => {
          investigationActions.acknowledge(inv.id)
          close()
        }}
      />
    )
  }

  if (pending?.kind === 'status') {
    const to = pending.to
    const extra = to !== 'open' && !inv.acknowledged ? ` Moving to ${STATUS_META[to].label} also acknowledges the case. ${ackEffect}` : ''
    return (
      <ConfirmDialog
        open
        title={`Change status to ${STATUS_META[to].label}?`}
        description={`${inv.id} is currently ${STATUS_META[inv.status].label}. ${to === 'resolved' ? `Resolved cases are treated as closed; you can reopen them later.${isAlert ? ` The linked alert ${alertLabel} is resolved too.` : ''}` : to === 'open' ? (isAlert ? (inv.status === 'resolved' ? `The linked alert ${alertLabel} is reopened and shows as awaiting review again.` : 'The linked alert stays acknowledged.') : '') : inv.status === 'resolved' && isAlert ? `The linked alert ${alertLabel} is reopened, then acknowledged because the case is being worked on.` : 'It will be marked as being worked on.'}${extra}`}
        confirmLabel={`Set ${STATUS_META[to].label}`}
        onCancel={close}
        onConfirm={() => {
          investigationActions.setStatus(inv.id, to)
          close()
        }}
      />
    )
  }

  if (pending?.kind === 'request-review') {
    return (
      <ConfirmDialog
        open
        title="Mark for human review?"
        description="A person will be asked to check the AI summary and evidence against the original footage. Add a reason if it helps the reviewer."
        confirmLabel="Mark for review"
        onCancel={close}
        onConfirm={() => {
          investigationActions.requestReview(inv.id, text)
          close()
        }}
      >
        <label htmlFor="review-reason" className="sr-only">Reason for review</label>
        <textarea id="review-reason" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Reason (optional)" className={fieldClass} />
      </ConfirmDialog>
    )
  }

  if (pending?.kind === 'complete-review') {
    return (
      <ConfirmDialog
        open
        title="Record review outcome"
        description="Record what the human reviewer found after checking the footage."
        confirmLabel="Complete review"
        confirmDisabled={!outcome}
        onCancel={close}
        onConfirm={() => {
          if (!outcome) return
          investigationActions.completeReview(inv.id, outcome, text)
          close()
        }}
      >
        <div role="radiogroup" aria-label="Review outcome" className="space-y-1.5">
          {OUTCOMES.map((o) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={outcome === o}
              onClick={() => setOutcome(o)}
              className={cn('flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-left text-sm hover:border-primary/40', outcome === o && 'border-primary/60 bg-primary-subtle')}
            >
              <span className={cn('size-3 rounded-full border border-muted-foreground', outcome === o && 'border-primary bg-primary')} aria-hidden />
              {OUTCOME_LABELS[o]}
            </button>
          ))}
        </div>
        <label htmlFor="review-comment" className="sr-only">Review comment</label>
        <textarea id="review-comment" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Comment (optional)" className={fieldClass} />
      </ConfirmDialog>
    )
  }

  return null
}

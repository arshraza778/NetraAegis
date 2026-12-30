import { useState } from 'react'
import { ShieldAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { TEXTAREA_CLASS } from '@/features/alerts/lib/presentation'

import { AUTHORISE_PHRASE, isValidAuthorisation, MIN_REASON_LENGTH, memoryReviewActions, type DecisionError } from '../store'
import type { Pattern, ReviewAction, ReviewRecord } from '../types'

const COPY: Record<ReviewAction, { title: string; button: string; body: string }> = {
  approve: { title: 'Approve pattern', button: 'Approve', body: 'Records this pattern as operator-approved memory. It is informational only.' },
  reject: { title: 'Reject pattern', button: 'Reject', body: 'Records that this pattern is wrong or not useful. The events behind it are not changed or deleted.' },
  correct: { title: 'Correct pattern', button: 'Save correction', body: 'Replaces the wording shown for this pattern with yours. The original proposal and its evidence stay on record.' },
  reset: { title: 'Return to proposed', button: 'Return to proposed', body: 'Removes your earlier decision so the pattern is waiting for review again.' },
}

const ERROR: Record<DecisionError, string> = {
  'authorisation-required': 'This pattern is security-relevant, so the decision needs your explicit authorisation.',
  'authorisation-invalid': 'The authorisation is incomplete: tick the box, type AUTHORISE exactly, and give a reason.',
  'correction-incomplete': 'A correction needs a title and a statement of at least a few words.',
}

interface FormProps {
  pattern: Pattern
  review: ReviewRecord | undefined
  action: ReviewAction
  onClose: () => void
}

function ReviewForm({ pattern, review, action, onClose }: FormProps) {
  const copy = COPY[action]
  const relevant = pattern.securityRelevance.relevant
  const [note, setNote] = useState('')
  const [title, setTitle] = useState(review?.correction?.title ?? pattern.title)
  const [statement, setStatement] = useState(review?.correction?.statement ?? pattern.statement)
  const [confirmed, setConfirmed] = useState(false)
  const [phrase, setPhrase] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const authorisation = { confirmed, phrase, reason }
  const authorised = !relevant || isValidAuthorisation(authorisation)
  const correctionOk = action !== 'correct' || (title.trim() !== '' && statement.trim().length >= 5)

  const submit = () => {
    const result = memoryReviewActions.decide(pattern, action, {
      note,
      correction: action === 'correct' ? { title, statement } : undefined,
      authorisation: relevant ? authorisation : undefined,
    })
    if (result.ok) onClose()
    else setError(ERROR[result.error])
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.body}</DialogDescription>
      </DialogHeader>
      <p className="rounded-md bg-muted px-3 py-2 text-xs"><b className="font-medium">{pattern.title}</b> · {pattern.cameraId}</p>

      {action === 'correct' && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Corrected title
            <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Corrected title" className="bg-background text-foreground" />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Corrected statement
            <textarea value={statement} onChange={(e) => setStatement(e.target.value)} aria-label="Corrected statement" className={TEXTAREA_CLASS} />
          </label>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
        Note (optional)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Why are you deciding this?" className={TEXTAREA_CLASS} />
      </label>

      {relevant ? (
        <fieldset className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3" data-testid="authorisation">
          <legend className="flex items-center gap-1.5 px-1 text-xs font-semibold text-red-300"><ShieldAlert className="size-3.5" /> Explicit authorisation required</legend>
          <ul className="list-disc pl-4 text-xs text-red-200/90">
            {pattern.securityRelevance.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <p className="text-[11px] text-muted-foreground">Your decision updates AI Memory only. It does not change alert rules, permissions, restricted zones or any security policy.</p>
          <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" aria-label="I am authorised to make security-relevant decisions" />
            I am authorised to make security-relevant decisions.
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Type {AUTHORISE_PHRASE} to confirm
            <Input value={phrase} onChange={(e) => setPhrase(e.target.value)} aria-label={`Type ${AUTHORISE_PHRASE} to confirm`} autoComplete="off" className="bg-background font-mono text-foreground" />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Reason for this decision (at least {MIN_REASON_LENGTH} characters)
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Authorisation reason" className={TEXTAREA_CLASS} />
          </label>
        </fieldset>
      ) : (
        <p className="text-[11px] text-muted-foreground">This pattern is not security-relevant, so no extra authorisation is needed. The decision is still memory-only.</p>
      )}

      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button disabled={!authorised || !correctionOk} onClick={submit} data-testid="confirm-decision">{copy.button}</Button>
      </DialogFooter>
    </>
  )
}

interface ReviewDialogProps {
  pattern: Pattern | undefined
  review: ReviewRecord | undefined
  action: ReviewAction | null
  onClose: () => void
}

export function ReviewDialog({ pattern, review, action, onClose }: ReviewDialogProps) {
  return (
    <Dialog open={Boolean(pattern && action)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {pattern && action && <ReviewForm key={`${pattern.id}:${action}`} pattern={pattern} review={review} action={action} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

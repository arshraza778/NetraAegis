import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

import { TEXTAREA_CLASS } from '../lib/presentation'

interface ResolveDialogProps {
  open: boolean
  title: string
  /** e.g. "INV-2041", when the alert has an investigation that will be resolved too */
  investigationId?: string
  onConfirm: (note: string) => void
  onClose: () => void
}

export function ResolveDialog({ open, title, investigationId, onConfirm, onClose }: ResolveDialogProps) {
  const [note, setNote] = useState('')
  const close = () => {
    setNote('')
    onClose()
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Resolve alert</DialogTitle>
          <DialogDescription>
            “{title}” will be marked Resolved and acknowledged, so the Overview, notifications and AI Assistant stop showing it as open.
            {investigationId ? ` Its investigation ${investigationId} will be resolved too.` : ''} You can reopen it later.
          </DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          Resolution note (optional)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was found or done?" className={TEXTAREA_CLASS} />
        </label>
        <DialogFooter>
          <Button variant="outline" onClick={close}>Cancel</Button>
          <Button
            onClick={() => {
              onConfirm(note)
              close()
            }}
          >
            Resolve alert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

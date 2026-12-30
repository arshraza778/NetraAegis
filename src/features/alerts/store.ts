import { dashboardActions } from '@/features/dashboard/store'
import { investigationActions, investigationStore, seedForEvent } from '@/features/investigations/store'
import { OPERATOR } from '@/features/investigations/lib/presentation'
import { createStore, useStore } from '@/lib/create-store'

import type { AlertNote } from './types'

/**
 * Alert notes only. An alert's status (acknowledged / resolved) is stored on the
 * shared event in the dashboard store, so every page sees the same state. Notes are
 * session-only, like the alerts themselves.
 */
interface AlertNotesState {
  notes: Record<string, AlertNote[]>
}

export const alertNotesStore = createStore<AlertNotesState>({ notes: {} })

export const useAlertNotes = (eventId: string | undefined): AlertNote[] | undefined =>
  useStore(alertNotesStore, (s) => (eventId ? s.notes[eventId] : undefined))

let counter = 0

/**
 * Alert actions. Each one updates the shared event and, when the alert has an
 * investigation, goes through that investigation too, so both always agree:
 *   acknowledge → case acknowledged;  resolve → case Resolved;  reopen → case Open again.
 */
export const alertActions = {
  acknowledge(eventId: string) {
    const seed = seedForEvent(eventId)
    if (seed) investigationActions.acknowledge(seed.id)
    dashboardActions.acknowledge(eventId)
  },

  resolve(eventId: string, note?: string) {
    const seed = seedForEvent(eventId)
    if (seed) investigationActions.setStatus(seed.id, 'resolved')
    dashboardActions.resolve(eventId)
    const text = note?.trim()
    if (text) alertActions.addNote(eventId, `Resolution note: ${text}`)
  },

  reopen(eventId: string) {
    const seed = seedForEvent(eventId)
    if (seed && investigationStore.getState().records[seed.id]?.status === 'resolved') {
      investigationActions.setStatus(seed.id, 'open')
    }
    dashboardActions.reopen(eventId)
  },

  addNote(eventId: string, text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    const note: AlertNote = { id: `alert-note-${Date.now()}-${(counter += 1)}`, text: trimmed, author: OPERATOR, createdAt: Date.now() }
    alertNotesStore.setState((s) => ({ notes: { ...s.notes, [eventId]: [...(s.notes[eventId] ?? []), note] } }))
  },
}

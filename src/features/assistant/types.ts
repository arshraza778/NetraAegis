import type { EventType, Severity } from '@/features/dashboard/types'

export type ConfidenceLevel = 'high' | 'medium' | 'low'

export interface TimelineEntry {
  id: string
  timestamp: number
  title: string
  type: EventType
  severity: Severity
  cameraId?: string
}

/**
 * A scripted, structured assistant answer. Everything is plain data (ids, not
 * objects) so conversations can be saved and restored.
 */
export interface AssistantResponse {
  summary: string
  /** Facts read directly from the (simulated) platform data */
  observed: string[]
  /** The assistant's reading of those facts — clearly separate from observations */
  interpretation: string[]
  confidence: {
    level: ConfidenceLevel
    /** 0–1 when a model score exists, otherwise null */
    score: number | null
    note: string
  }
  cameraIds: string[]
  incidentIds: string[]
  timeline?: TimelineEntry[]
  followUps?: string[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  createdAt: number
  response?: AssistantResponse
  /** Sent through the voice demo (simulated transcript) */
  viaVoiceDemo?: boolean
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}

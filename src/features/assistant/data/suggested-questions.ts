import { Activity, CarFront, DoorOpen, History, VideoOff, type LucideIcon } from 'lucide-react'

export interface SuggestedQuestion {
  text: string
  icon: LucideIcon
  hint: string
}

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  { text: 'What happened at the main entrance today?', icon: DoorOpen, hint: 'Gate activity and alerts' },
  { text: 'Show unusual activities in the last 24 hours.', icon: Activity, hint: 'Anomalies and open alerts' },
  { text: 'Which cameras are offline?', icon: VideoOff, hint: 'Connection and health' },
  { text: 'Investigate the latest parking incident.', icon: CarFront, hint: 'Visitor and basement parking' },
  { text: 'Show the activity timeline for Building A.', icon: History, hint: 'Tower A lobby camera' },
]

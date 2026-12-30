import { useState } from 'react'
import { Brain, Check, Copy, Eye, Gauge, History, Mic, Siren, Sparkles, User, Video } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EVENT_META, SEVERITY_META } from '@/features/dashboard/lib/presentation'
import { formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { responseToText } from '../engine/response-engine'
import type { AssistantResponse, ChatMessage, ConfidenceLevel } from '../types'
import { CameraReference, IncidentReference } from './references'

const fullTime = (ts: number) => new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

function Timestamp({ ts, className }: { ts: number; className?: string }) {
  return (
    <time dateTime={new Date(ts).toISOString()} title={fullTime(ts)} className={cn('font-mono text-[10.5px] text-muted-foreground tabular-nums', className)}>
      {formatShortTime(ts)}
    </time>
  )
}

export function UserMessage({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-end gap-3" data-role="user-message">
      <div className="flex max-w-[85%] flex-col items-end gap-1 @min-[700px]:max-w-[70%]">
        <p className="rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground">
          {message.text}
        </p>
        <div className="flex items-center gap-2">
          {message.viaVoiceDemo && (
            <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Mic className="size-3" /> Simulated voice transcript
            </span>
          )}
          <Timestamp ts={message.createdAt} />
        </div>
      </div>
      <span className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground @min-[560px]:flex" aria-hidden>
        <User className="size-4" />
      </span>
    </div>
  )
}

const CONFIDENCE_META: Record<ConfidenceLevel, { label: string; bar: string; text: string; width: number }> = {
  high: { label: 'High confidence', bar: 'bg-success', text: 'text-success', width: 88 },
  medium: { label: 'Medium confidence', bar: 'bg-warning', text: 'text-warning', width: 60 },
  low: { label: 'Low confidence', bar: 'bg-destructive', text: 'text-destructive', width: 28 },
}

function Section({ icon: Icon, title, children, label }: { icon: typeof Eye; title: string; children: React.ReactNode; label?: string }) {
  return (
    <section aria-label={label ?? title}>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
        <Icon className="size-3.5 text-primary" /> {title}
      </h3>
      {children}
    </section>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-foreground/90">
          <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

interface AssistantMessageProps {
  message: ChatMessage
  response: AssistantResponse
  onOpenIncident: (id: string) => void
  onFollowUp: (question: string) => void
  followUpsDisabled?: boolean
}

export function AssistantMessage({ message, response: r, onOpenIncident, onFollowUp, followUpsDisabled }: AssistantMessageProps) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')
  const conf = CONFIDENCE_META[r.confidence.level]

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(responseToText(r))
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
    window.setTimeout(() => setCopy('idle'), 1800)
  }

  return (
    <div className="flex gap-3" data-role="assistant-message">
      <span className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground @min-[560px]:flex" aria-hidden>
        <Sparkles className="size-4" />
      </span>
      <article className="min-w-0 flex-1 overflow-hidden rounded-2xl rounded-tl-sm border border-border bg-card">
        <p className="border-b border-border px-4 py-3 text-sm leading-relaxed font-medium">{r.summary}</p>

        <div className="space-y-4 px-4 py-3.5">
          {r.observed.length > 0 && (
            <Section icon={Eye} title="Observed">
              <Bullets items={r.observed} />
            </Section>
          )}

          {r.timeline && r.timeline.length > 0 && (
            <Section icon={History} title="Activity timeline">
              <ol className="relative space-y-0.5 border-l border-border pl-4">
                {r.timeline.map((t) => {
                  const meta = EVENT_META[t.type]
                  return (
                    <li key={t.id} className="relative flex items-center gap-2.5 py-1 text-[13px]">
                      <span className={cn('absolute -left-[21px] size-2.5 rounded-full ring-2 ring-card', SEVERITY_META[t.severity].dot)} />
                      <span className="w-11 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">{formatShortTime(t.timestamp)}</span>
                      <meta.icon className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 truncate">{t.title}</span>
                    </li>
                  )
                })}
              </ol>
            </Section>
          )}

          {r.interpretation.length > 0 && (
            <Section icon={Brain} title="AI interpretation · simulated" label="AI interpretation">
              <div className="rounded-lg border border-primary/20 bg-primary-subtle/60 px-3 py-2">
                <Bullets items={r.interpretation} />
              </div>
            </Section>
          )}

          <Section icon={Gauge} title="Confidence & uncertainty" label="Confidence">
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn('text-[13px] font-medium', conf.text)}>
                {conf.label}
                {r.confidence.score !== null && ` · ${Math.round(r.confidence.score * 100)}%`}
              </span>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className={cn('h-full rounded-full', conf.bar)} style={{ width: `${r.confidence.score !== null ? r.confidence.score * 100 : conf.width}%` }} />
              </div>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{r.confidence.note}</p>
          </Section>

          {(r.cameraIds.length > 0 || r.incidentIds.length > 0) && (
            <div className="grid gap-3 @min-[760px]:grid-cols-2">
              {r.cameraIds.length > 0 && (
                <Section icon={Video} title="Relevant cameras" label="Relevant cameras">
                  <div className="flex flex-wrap gap-1.5">
                    {r.cameraIds.map((id) => (
                      <CameraReference key={id} cameraId={id} />
                    ))}
                  </div>
                </Section>
              )}
              {r.incidentIds.length > 0 && (
                <Section icon={Siren} title="Related incidents" label="Related incidents">
                  <div className="flex flex-wrap gap-1.5">
                    {r.incidentIds.map((id) => (
                      <IncidentReference key={id} incidentId={id} onOpen={onOpenIncident} />
                    ))}
                  </div>
                </Section>
              )}
            </div>
          )}

          {r.followUps && r.followUps.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Follow-up questions">
              {r.followUps.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={followUpsDisabled}
                  onClick={() => onFollowUp(q)}
                  className="rounded-full border border-primary/30 bg-primary-subtle px-3 py-1 text-xs text-accent-foreground transition-colors hover:border-primary/60 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-border bg-muted/30 px-4 py-2">
          <Timestamp ts={message.createdAt} />
          <Badge variant="muted" className="text-[10px]">Scripted demo response</Badge>
          <button
            type="button"
            onClick={copyText}
            className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Copy response"
          >
            {copy === 'copied' ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copy === 'copied' ? 'Copied' : copy === 'failed' ? 'Copy unavailable' : 'Copy'}
          </button>
        </footer>
      </article>
    </div>
  )
}

export function ThinkingIndicator() {
  return (
    <div className="flex gap-3" role="status" aria-label="Assistant is analysing">
      <span className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground @min-[560px]:flex" aria-hidden>
        <Sparkles className="size-4" />
      </span>
      <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3">
        <span className="flex gap-1">
          {[0, 150, 300].map((d) => (
            <span key={d} className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce" style={{ animationDelay: `${d}ms` }} />
          ))}
        </span>
        <span className="text-xs text-muted-foreground">Checking simulated camera and alert data…</span>
      </div>
    </div>
  )
}

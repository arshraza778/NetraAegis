import { useEffect, useRef } from 'react'
import { Loader2, Mic, MicOff, Square, Volume2, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * VOICE INTERFACE DEMONSTRATION ONLY.
 * Nothing here touches the microphone or plays audio: no getUserMedia,
 * no SpeechRecognition, no speechSynthesis. States are driven by buttons.
 */
export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking'

const BAR_COUNT = 28
// Fixed, deterministic bar profile so the waveform looks organic but needs no audio input
const BARS = Array.from({ length: BAR_COUNT }, (_, i) => ({
  height: 30 + Math.round(Math.abs(Math.sin(i * 1.7) * 55 + Math.cos(i * 0.6) * 15)),
  delay: (i * 83) % 1100,
}))

function Waveform({ state }: { state: VoiceState }) {
  const active = state === 'listening' || state === 'speaking'
  return (
    <div className="flex h-14 items-center justify-center gap-[3px]" aria-hidden data-testid="voice-waveform">
      {BARS.map((bar, i) => (
        <span
          key={i}
          className={cn(
            'w-1 origin-center rounded-full transition-colors',
            state === 'listening' && 'bg-primary motion-safe:animate-wave',
            state === 'speaking' && 'bg-info motion-safe:animate-wave',
            !active && 'bg-muted-foreground/30',
          )}
          style={{
            height: active ? `${bar.height}%` : '12%',
            animationDelay: `${bar.delay}ms`,
            animationDuration: state === 'speaking' ? '0.8s' : undefined,
          }}
        />
      ))}
    </div>
  )
}

const STATE_COPY: Record<VoiceState, { title: string; detail: string }> = {
  idle: {
    title: 'Voice ready (demo)',
    detail: 'Press the microphone to preview the listening state. Voice recognition is not connected.',
  },
  listening: {
    title: 'Listening… (simulated)',
    detail: 'No audio is being captured. Use a sample question to continue the demo.',
  },
  processing: {
    title: 'Processing sample question…',
    detail: 'The scripted demo engine is preparing a reply.',
  },
  speaking: {
    title: 'Speaking… (simulated)',
    detail: 'No audio is played. The reply is shown as text in the conversation.',
  },
}

interface VoicePanelProps {
  state: VoiceState
  sampleQuestion: string
  onStart: () => void
  onUseSample: () => void
  onStop: () => void
  onClose: () => void
}

export function VoicePanel({ state, sampleQuestion, onStart, onUseSample, onStop, onClose }: VoicePanelProps) {
  const copy = STATE_COPY[state]
  const active = state !== 'idle'
  const stopRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (active) onStop()
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onStop, onClose])

  useEffect(() => {
    if (active) stopRef.current?.focus()
  }, [active])

  return (
    <section
      aria-label="Voice interaction demo"
      data-voice-state={state}
      className="relative overflow-hidden rounded-xl border border-primary/30 bg-card shadow-lg shadow-black/30 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Mic className="size-4 text-primary" />
        <p className="text-sm font-medium">Voice interaction</p>
        <Badge variant="warning" className="font-mono text-[10px] tracking-wide">
          DEMO / NOT CONNECTED
        </Badge>
        <Button variant="ghost" size="icon-sm" className="ml-auto text-muted-foreground" aria-label="Close voice panel" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="grid items-center gap-4 px-4 py-4 @min-[640px]:grid-cols-[auto_1fr_auto]">
        {/* Mic / state orb */}
        <div className="relative mx-auto flex size-20 items-center justify-center">
          {state === 'listening' && (
            <>
              <span className="absolute inset-0 rounded-full bg-primary/25 motion-safe:animate-ping" />
              <span className="absolute inset-2 rounded-full bg-primary/20" />
            </>
          )}
          {state === 'speaking' && <span className="absolute inset-1 rounded-full border-2 border-info/50 motion-safe:animate-pulse" />}
          <button
            type="button"
            onClick={state === 'idle' ? onStart : onStop}
            aria-label={state === 'idle' ? 'Start voice demo' : 'Stop voice interaction'}
            className={cn(
              'relative flex size-14 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none',
              state === 'idle' && 'bg-primary text-primary-foreground hover:bg-primary-hover',
              state === 'listening' && 'bg-primary text-primary-foreground',
              state === 'processing' && 'bg-secondary text-foreground',
              state === 'speaking' && 'bg-info/20 text-info',
            )}
          >
            {state === 'processing' ? (
              <Loader2 className="size-6 motion-safe:animate-spin" />
            ) : state === 'speaking' ? (
              <Volume2 className="size-6" />
            ) : (
              <Mic className="size-6" />
            )}
          </button>
        </div>

        <div className="min-w-0 text-center @min-[640px]:text-left" aria-live="polite">
          <p className="text-sm font-semibold" data-testid="voice-state-title">{copy.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{copy.detail}</p>
          <Waveform state={state} />
          {state === 'listening' && (
            <p className="truncate text-xs text-muted-foreground">
              Sample transcript: <span className="text-foreground">“{sampleQuestion}”</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2 @min-[640px]:flex-col">
          {state === 'idle' && (
            <Button size="sm" onClick={onStart}>
              <Mic /> Start listening demo
            </Button>
          )}
          {state === 'listening' && (
            <Button size="sm" onClick={onUseSample}>
              Use sample question
            </Button>
          )}
          {active && (
            <Button ref={stopRef} size="sm" variant="destructive" onClick={onStop}>
              <Square className="fill-current" /> Stop voice
            </Button>
          )}
          {state === 'idle' && (
            <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <MicOff className="size-3" /> Microphone not accessed
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

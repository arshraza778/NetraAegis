import { useLayoutEffect, useRef } from 'react'
import { Mic, SendHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onVoice: () => void
  voiceActive: boolean
  pending: boolean
}

export function Composer({ value, onChange, onSend, onVoice, voiceActive, pending }: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const canSend = value.trim().length > 0 && !pending

  // Grow with content up to ~6 lines
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [value])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (canSend) onSend()
      }}
      className="flex items-end gap-2 rounded-xl border border-border bg-card p-2 transition-colors focus-within:border-primary/50"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant={voiceActive ? 'default' : 'ghost'}
            size="icon"
            onClick={onVoice}
            aria-pressed={voiceActive}
            aria-label="Voice input (demo, not connected)"
            className={cn('shrink-0', !voiceActive && 'text-muted-foreground')}
          >
            <Mic />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Voice input · demo, not connected</TooltipContent>
      </Tooltip>

      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            if (canSend) onSend()
          }
        }}
        placeholder="Ask about cameras or incidents…"
        aria-label="Message the assistant"
        className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground"
      />

      <Button type="submit" size="icon" disabled={!canSend} aria-label="Send message" className="shrink-0">
        <SendHorizontal />
      </Button>
    </form>
  )
}

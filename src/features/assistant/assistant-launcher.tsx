import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Maximize2, Send, Sparkles, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import { getDemoReply, SUGGESTED_PROMPTS } from './demo-replies'

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
}

const WELCOME: Message = {
  id: 0,
  role: 'assistant',
  text: 'Hi, I’m the VI Assistant. This is a scripted demo — I answer from the simulated dashboard data only.',
}

/** Floating assistant button, present on every page of the shell. */
export function AssistantLauncher() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([WELCOME])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const nextId = useRef(1)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  useEffect(() => {
    if (open) inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || typing) return
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: trimmed }])
    setDraft('')
    setTyping(true)
    timer.current = window.setTimeout(() => {
      setMessages((m) => [...m, { id: nextId.current++, role: 'assistant', text: getDemoReply(trimmed) }])
      setTyping(false)
    }, 650)
  }

  return (
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="VI Assistant"
          className="flex h-[min(520px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-2xl shadow-black/50 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
        >
          <header className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Bot className="size-4" />
            </span>
            <p className="text-sm font-semibold">VI Assistant</p>
            <Badge variant="muted" className="text-[10px]">Demo</Badge>
            <Button asChild variant="ghost" size="sm" className="ml-auto h-7 px-2 text-xs text-muted-foreground">
              <Link to="/assistant" onClick={() => setOpen(false)} aria-label="Open full assistant page">
                <Maximize2 /> Full view
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <p
                  className={cn(
                    'max-w-[85%] rounded-lg px-3 py-2 text-[13px] leading-relaxed whitespace-pre-line',
                    m.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-card text-foreground',
                  )}
                >
                  {m.text}
                </p>
              </div>
            ))}
            {typing && (
              <div className="flex gap-1 rounded-lg border border-border bg-card px-3 py-3 w-fit" aria-label="Assistant is typing">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="size-1.5 rounded-full bg-muted-foreground motion-safe:animate-bounce"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            )}
            {messages.length === 1 && !typing && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => send(p)}
                    className="rounded-full border border-primary/30 bg-primary-subtle px-2.5 py-1 text-xs text-accent-foreground transition-colors hover:border-primary/60"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault()
              send(draft)
            }}
          >
            <Input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about cameras, alerts…"
              aria-label="Message the assistant"
              className="h-9 bg-card"
            />
            <Button type="submit" size="icon" aria-label="Send" disabled={!draft.trim() || typing}>
              <Send />
            </Button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close VI Assistant' : 'Open VI Assistant'}
        className="flex h-11 items-center gap-2 rounded-full bg-primary pr-4 pl-3 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/30 transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        {open ? <X className="size-4.5" /> : <Sparkles className="size-4.5" />}
        Ask VI
      </button>
    </div>
  )
}

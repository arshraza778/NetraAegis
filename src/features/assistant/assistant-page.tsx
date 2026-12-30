import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, History, Plus, Sparkles } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { AssistantMessage, ThinkingIndicator, UserMessage } from './components/chat-messages'
import { Composer } from './components/composer'
import { ConversationSidebar } from './components/conversation-sidebar'
import { IncidentDialog } from './components/incident-dialog'
import { VoicePanel, type VoiceState } from './components/voice-panel'
import { SUGGESTED_QUESTIONS } from './data/suggested-questions'
import { conversationActions, useConversations, type AskOptions } from './store/conversation-store'

const SPEAKING_DEMO_MS = 5000

/**
 * AI Assistant page. Responses come from a SCRIPTED DEMO engine that reads the
 * simulated camera/alert data — no AI model, no external API, no audio.
 */
export function AssistantPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const conversations = useConversations((s) => s.conversations)
  const pending = useConversations((s) => s.pending)
  const active = useMemo(() => conversations.find((c) => c.id === conversationId), [conversations, conversationId])
  const isPending = active ? pending.includes(active.id) : false
  const notFound = conversationId !== undefined && !active

  const [draft, setDraft] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [incidentId, setIncidentId] = useState<string | null>(null)

  // Voice demo
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [sampleIndex, setSampleIndex] = useState(0)
  const voiceSession = useRef(0)
  const speakTimer = useRef<number | undefined>(undefined)

  const scrollRef = useRef<HTMLDivElement>(null)
  const messageCount = active?.messages.length ?? 0

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: messageCount > 0 ? 'smooth' : 'auto' })
  }, [messageCount, isPending, conversationId])

  useEffect(() => () => window.clearTimeout(speakTimer.current), [])

  // Close the history drawer with Escape
  useEffect(() => {
    if (!historyOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setHistoryOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [historyOpen])

  const send = useCallback(
    (text: string, options?: AskOptions) => {
      const trimmed = text.trim()
      if (!trimmed) return
      if (active) {
        conversationActions.ask(active.id, trimmed, options)
      } else {
        const id = conversationActions.start(trimmed, options)
        navigate(`/assistant/${id}`, { replace: true })
      }
    },
    [active, navigate],
  )

  const sendDraft = () => {
    send(draft)
    setDraft('')
  }

  const newConversation = () => {
    setHistoryOpen(false)
    setDraft('')
    navigate('/assistant')
  }

  const deleteConversation = (id: string) => {
    conversationActions.remove(id)
    if (id === conversationId) navigate('/assistant', { replace: true })
  }

  // ---- Voice demo state machine (buttons only; no audio APIs are used) ----
  const stopVoice = useCallback(() => {
    voiceSession.current += 1
    window.clearTimeout(speakTimer.current)
    setVoiceState('idle')
  }, [])

  const closeVoice = useCallback(() => {
    stopVoice()
    setVoiceOpen(false)
  }, [stopVoice])

  const toggleVoicePanel = () => (voiceOpen ? closeVoice() : setVoiceOpen(true))

  const sampleQuestion = SUGGESTED_QUESTIONS[sampleIndex % SUGGESTED_QUESTIONS.length].text

  const sendSampleQuestion = () => {
    const session = ++voiceSession.current
    setVoiceState('processing')
    setSampleIndex((i) => i + 1)
    send(sampleQuestion, {
      viaVoiceDemo: true,
      onReply: () => {
        if (voiceSession.current !== session) return
        setVoiceState('speaking')
        speakTimer.current = window.setTimeout(() => {
          if (voiceSession.current === session) setVoiceState('idle')
        }, SPEAKING_DEMO_MS)
      },
    })
  }

  const showWelcome = !active || active.messages.length === 0

  return (
    <div className="@container flex h-full min-h-0">
      {/* History: inline on wide containers */}
      <ConversationSidebar
        className="hidden @min-[900px]:flex"
        conversations={conversations}
        activeId={active?.id}
        pending={pending}
        onNew={newConversation}
        onDelete={deleteConversation}
      />

      {/* History: drawer on narrow containers */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 @min-[900px]:hidden" role="dialog" aria-modal="true" aria-label="Conversation history">
          <button type="button" aria-label="Close history" className="absolute inset-0 bg-black/60" onClick={() => setHistoryOpen(false)} />
          <ConversationSidebar
            className="relative w-[min(20rem,85vw)] shadow-2xl motion-safe:animate-in motion-safe:slide-in-from-left"
            conversations={conversations}
            activeId={active?.id}
            pending={pending}
            onNew={newConversation}
            onDelete={deleteConversation}
            onNavigate={() => setHistoryOpen(false)}
            onClose={() => setHistoryOpen(false)}
          />
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col" aria-label="Chat">
        <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground @min-[900px]:hidden"
            aria-label="Show conversation history"
            onClick={() => setHistoryOpen(true)}
          >
            <History />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold" data-testid="chat-title">
              {active ? active.title : notFound ? 'Conversation not found' : 'New conversation'}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">Security operations assistant · Green Valley Residency</p>
          </div>
          <Badge variant="warning" className="hidden text-[10px] @min-[520px]:inline-flex">
            Scripted demo · no AI model connected
          </Badge>
          <Button variant="outline" size="sm" onClick={newConversation} className="@min-[900px]:hidden" aria-label="New conversation">
            <Plus /> <span className="hidden @min-[520px]:inline">New</span>
          </Button>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto" aria-live="polite">
          <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
            {notFound && (
              <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" />
                <div>
                  <p className="font-medium">This conversation doesn’t exist in this browser.</p>
                  <p className="text-xs text-muted-foreground">
                    It may have been deleted. Asking a question below starts a new conversation.{' '}
                    <Link to="/assistant" className="text-primary hover:underline">Start fresh</Link>
                  </p>
                </div>
              </div>
            )}

            {showWelcome && (
              <div className="pt-4 text-center @min-[700px]:pt-10">
                <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Sparkles className="size-6" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">How can I help with site security today?</h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                  Ask about cameras, incidents or activity. Answers are scripted from the simulated demo data and always show what was observed, how it was interpreted and how confident the assessment is.
                </p>
                <div className="mt-6 grid gap-2 text-left @min-[640px]:grid-cols-2" aria-label="Suggested questions">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q.text}
                      type="button"
                      onClick={() => send(q.text)}
                      disabled={isPending}
                      className="group flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-primary-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-primary">
                        <q.icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium">{q.text}</span>
                        <span className="block text-xs text-muted-foreground">{q.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {active?.messages.map((m) =>
              m.role === 'user' ? (
                <UserMessage key={m.id} message={m} />
              ) : m.response ? (
                <AssistantMessage
                  key={m.id}
                  message={m}
                  response={m.response}
                  onOpenIncident={setIncidentId}
                  onFollowUp={(q) => send(q)}
                  followUpsDisabled={isPending}
                />
              ) : null,
            )}
            {isPending && <ThinkingIndicator />}
          </div>
        </div>

        <div className="mx-auto w-full max-w-3xl space-y-2 px-4 pt-2 pb-4">
          {voiceOpen && (
            <VoicePanel
              state={voiceState}
              sampleQuestion={sampleQuestion}
              onStart={() => setVoiceState('listening')}
              onUseSample={sendSampleQuestion}
              onStop={stopVoice}
              onClose={closeVoice}
            />
          )}

          {!showWelcome && (
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5" aria-label="Suggested questions">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q.text}
                  type="button"
                  onClick={() => send(q.text)}
                  disabled={isPending}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:opacity-50"
                >
                  <q.icon className="size-3.5 text-primary" />
                  {q.text}
                </button>
              ))}
            </div>
          )}

          <Composer
            value={draft}
            onChange={setDraft}
            onSend={sendDraft}
            onVoice={toggleVoicePanel}
            voiceActive={voiceOpen}
            pending={isPending}
          />
          <p className={cn('text-center text-[10.5px] text-muted-foreground')}>
            Simulated demo data only. Verify every finding on the live camera feed before acting.
          </p>
        </div>
      </section>

      <IncidentDialog incidentId={incidentId} onClose={() => setIncidentId(null)} />
    </div>
  )
}

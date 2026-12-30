import { Link } from 'react-router-dom'
import { MessageSquare, Plus, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import type { Conversation } from '../types'

interface ConversationSidebarProps {
  conversations: Conversation[]
  activeId?: string
  pending: string[]
  onNew: () => void
  onDelete: (id: string) => void
  /** Called after choosing a conversation (closes the drawer on small screens) */
  onNavigate?: () => void
  onClose?: () => void
  className?: string
}

function preview(c: Conversation) {
  const last = c.messages[c.messages.length - 1]
  if (!last) return 'No messages yet'
  return last.role === 'assistant' ? last.response?.summary ?? '' : last.text
}

function groupLabel(ts: number) {
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  if (ts >= startOfToday) return 'Today'
  if (ts >= startOfToday - 86_400_000) return 'Yesterday'
  return 'Earlier'
}

export function ConversationSidebar({
  conversations,
  activeId,
  pending,
  onNew,
  onDelete,
  onNavigate,
  onClose,
  className,
}: ConversationSidebarProps) {
  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
  const groups = sorted.reduce<{ label: string; items: Conversation[] }[]>((acc, c) => {
    const label = groupLabel(c.updatedAt)
    const group = acc.find((g) => g.label === label)
    if (group) group.items.push(c)
    else acc.push({ label, items: [c] })
    return acc
  }, [])

  return (
    <aside aria-label="Conversation history" className={cn('flex h-full w-72 shrink-0 flex-col border-r border-border bg-sidebar', className)}>
      <div className="flex items-center gap-2 px-3 pt-3">
        <Button className="flex-1" onClick={onNew}>
          <Plus /> New conversation
        </Button>
        {onClose && (
          <Button variant="ghost" size="icon" aria-label="Close history" onClick={onClose}>
            <X />
          </Button>
        )}
      </div>

      <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-3" aria-label="Conversations">
        {sorted.length === 0 && (
          <p className="px-3 py-8 text-center text-xs text-muted-foreground">No conversations yet. Ask a question to start one.</p>
        )}
        {groups.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((c) => {
                const active = c.id === activeId
                return (
                  <li key={c.id} className="group/item relative">
                    <Link
                      to={`/assistant/${c.id}`}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex gap-2.5 rounded-md px-2.5 py-2 pr-9 transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        active && 'bg-primary-subtle',
                      )}
                    >
                      <MessageSquare className={cn('mt-0.5 size-4 shrink-0 text-muted-foreground', active && 'text-primary')} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn('truncate text-[13px] font-medium', active ? 'text-foreground' : 'text-sidebar-foreground')}>{c.title}</span>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{formatShortTime(c.updatedAt)}</span>
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {pending.includes(c.id) ? 'Assistant is replying…' : preview(c)}
                        </span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(c.id)}
                      aria-label={`Delete conversation: ${c.title}`}
                      className="absolute top-2 right-1.5 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <p className="border-t border-border px-4 py-2.5 text-[10.5px] text-muted-foreground">
        History is stored in this browser only (demo).
      </p>
    </aside>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

import { Input } from '@/components/ui/input'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { STATUS_META } from '@/features/dashboard/lib/presentation'
import { dashboardActions } from '@/features/dashboard/store'
import { cn } from '@/lib/utils'

/** Find a camera by name, ID or location and open it. Press "/" to focus. */
export function CameraSearch() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return DEMO_CAMERAS
    return DEMO_CAMERAS.filter((c) =>
      [c.id, c.name, c.location, c.zone, String(c.number)].some((v) => v.toLowerCase().includes(q)),
    )
  }, [query])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === '/' && !target.closest('input, textarea, [contenteditable="true"]')) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const choose = (cameraId: string) => {
    if (pathname === '/') dashboardActions.openViewer(cameraId)
    else navigate(`/cameras/${cameraId}`)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(i + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(i - 1, 0))
          } else if (e.key === 'Enter' && results[active]) {
            choose(results[active].id)
          } else if (e.key === 'Escape') {
            setOpen(false)
            inputRef.current?.blur()
          }
        }}
        placeholder="Search cameras…"
        aria-label="Search cameras"
        role="combobox"
        aria-expanded={open}
        aria-controls="camera-search-results"
        className="h-8 bg-card pr-8 pl-8 text-[13px]"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground">
        /
      </kbd>

      {open && (
        <ul
          id="camera-search-results"
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-xl"
        >
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">No cameras match “{query}”.</li>
          )}
          {results.map((camera, i) => (
            <li
              key={camera.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(camera.id)
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px]',
                i === active && 'bg-accent text-accent-foreground',
              )}
            >
              <camera.icon className="size-4 text-muted-foreground" />
              <span className="flex-1 truncate">{camera.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{camera.id}</span>
              <span className={cn('size-1.5 rounded-full', STATUS_META[camera.status].dot)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

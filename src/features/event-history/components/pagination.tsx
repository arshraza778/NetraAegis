import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { PAGE_SIZES } from '../lib/history'
import { SELECT_CLASS } from '../lib/presentation'
import type { Page } from '../types'

/** 1 … 4 5 6 … 20, always including the first, last and current pages. */
function pageNumbers(current: number, count: number): (number | 'gap')[] {
  const wanted = new Set([1, count, current - 1, current, current + 1].filter((n) => n >= 1 && n <= count))
  const sorted = [...wanted].sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push('gap')
    out.push(n)
  })
  return out
}

interface PaginationProps {
  page: Page<unknown>
  size: number
  onPage: (page: number) => void
  onSize: (size: number) => void
}

export function Pagination({ page, size, onPage, onSize }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        Showing <span className="font-mono text-foreground">{page.from}–{page.to}</span> of <span className="font-mono text-foreground">{page.total}</span> events
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Rows
          <select value={size} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page" className={cn(SELECT_CLASS, 'h-8 w-auto')}>
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="size-8" aria-label="Previous page" disabled={page.page <= 1} onClick={() => onPage(page.page - 1)}>
            <ChevronLeft />
          </Button>
          {pageNumbers(page.page, page.pageCount).map((n, i) =>
            n === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-muted-foreground" aria-hidden>…</span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onPage(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page.page ? 'page' : undefined}
                className={cn(
                  'h-8 min-w-8 rounded-md border border-transparent px-2 font-mono text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                  n === page.page && 'border-primary/40 bg-primary-subtle text-accent-foreground',
                )}
              >
                {n}
              </button>
            ),
          )}
          <Button variant="outline" size="icon" className="size-8" aria-label="Next page" disabled={page.page >= page.pageCount} onClick={() => onPage(page.page + 1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
    </nav>
  )
}

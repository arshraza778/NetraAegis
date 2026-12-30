import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Video } from 'lucide-react'

import { formatDate, formatShortTime } from '@/lib/format'

import type { Investigation } from '../types'
import { AckBadge, ReviewBadge, SeverityBadge, StatusBadge } from './badges'

export function InvestigationTable({ investigations, search }: { investigations: Investigation[]; search: string }) {
  const navigate = useNavigate()
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[980px] text-left text-sm" aria-label="Investigations">
        <thead className="border-b border-border text-[11px] tracking-wider text-muted-foreground uppercase">
          <tr>
            <th className="px-4 py-3 font-medium">Investigation</th>
            <th className="px-4 py-3 font-medium">Severity</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">First detected</th>
            <th className="px-4 py-3 font-medium">Cameras</th>
            <th className="px-4 py-3 font-medium">Human review</th>
            <th className="w-10 px-4 py-3" aria-hidden />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {investigations.map((inv) => {
            const href = `/investigations/${inv.id}`
            return (
              <tr key={inv.id} onClick={() => navigate(href, { state: { listSearch: search } })} className="group cursor-pointer transition-colors hover:bg-surface-raised" data-testid="investigation-row">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{inv.id}</span>
                    {!inv.acknowledged && <AckBadge acknowledged={false} />}
                  </div>
                  <Link
                    to={href}
                    state={{ listSearch: search }}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 block font-medium text-foreground group-hover:text-primary focus-visible:underline focus-visible:outline-none"
                  >
                    {inv.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{inv.location.split(' (+')[0]}</p>
                </td>
                <td className="px-4 py-3"><SeverityBadge severity={inv.severity} /></td>
                <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                <td className="px-4 py-3">
                  <p className="font-mono text-xs">{formatShortTime(inv.firstDetected)}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(inv.firstDetected)}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs"><Video className="size-3.5 text-muted-foreground" /> {inv.cameras.length}</span>
                </td>
                <td className="px-4 py-3"><ReviewBadge state={inv.review.state} /></td>
                <td className="px-4 py-3 text-muted-foreground"><ChevronRight className="size-4 group-hover:text-primary" /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

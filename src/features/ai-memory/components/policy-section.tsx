import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Check, Lock, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { DEMO_CAMERAS } from '@/features/dashboard/data/demo-data'
import { AREAS } from '@/features/environment-map/data/layout'
import { camerasInArea } from '@/features/environment-map/lib/coverage'
import type { HistoryEntry } from '@/features/event-history/types'

import { buildPolicyRegister, PATTERN_LIMITS } from '../lib/policy'
import type { PolicyItem } from '../types'
import { SimulatedBadge } from './shared'

function Row({ item, note }: { item: PolicyItem; note?: React.ReactNode }) {
  return (
    <li data-testid="policy-item" className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Lock className="size-3.5 text-primary" aria-hidden />
        <h4 className="min-w-0 flex-1 text-sm font-medium">{item.title}</h4>
        <Badge variant="muted">Read-only</Badge>
        <SimulatedBadge />
      </div>
      <p className="text-xs">{item.statement}</p>
      <p className="text-[11px] text-muted-foreground">Source: {item.source} · Enforced by: {item.enforcedBy}</p>
      {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
    </li>
  )
}

/** Security Policy Memory: a read-only register, kept apart from everything learned. */
export function PolicySection({ entries }: { entries: HistoryEntry[] }) {
  const { restrictedZones, safeguards } = useMemo(() => buildPolicyRegister(AREAS), [])
  const observed = useMemo(() => {
    const map = new Map<string, number>()
    for (const area of AREAS.filter((a) => a.restricted)) {
      const ids = new Set(camerasInArea(area, DEMO_CAMERAS).map((c) => c.id))
      map.set(`policy:restricted:${area.id}`, entries.filter((e) => e.camera && ids.has(e.camera.id)).length)
    }
    return map
  }, [entries])

  return (
    <div className="flex flex-col gap-6" data-testid="policy-section">
      <section aria-label="What patterns can and cannot do" className="grid gap-4 rounded-xl border border-primary/30 bg-primary-subtle/30 p-4 @min-[900px]:grid-cols-2">
        <div className="@min-[900px]:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Lock className="size-4 text-primary" /> Security policy is separate from learned memory</h3>
          <p className="mt-1 text-xs text-muted-foreground">Nothing on this tab can be edited here, and no learned pattern is connected to it. Policy changes are made by authorised administrators outside AI Memory; this demo has no policy editor.</p>
        </div>
        <div>
          <h4 className="mb-1.5 text-xs font-semibold text-green-300">Learned patterns may</h4>
          <ul className="flex flex-col gap-1.5 text-xs">
            {PATTERN_LIMITS.may.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-success" />{t}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="mb-1.5 text-xs font-semibold text-red-300">Learned patterns may never</h4>
          <ul className="flex flex-col gap-1.5 text-xs">
            {PATTERN_LIMITS.mayNot.map((t) => <li key={t} className="flex gap-2"><X className="mt-0.5 size-3.5 shrink-0 text-red-300" />{t}</li>)}
          </ul>
        </div>
      </section>

      <section aria-label="Restricted zones" className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-semibold">Restricted zones <span className="font-mono text-xs font-normal text-muted-foreground">{restrictedZones.length}</span></h3>
          <p className="text-xs text-muted-foreground">Access designations from the simulated layout.</p>
        </div>
        <ul className="grid gap-3 @min-[900px]:grid-cols-2">
          {restrictedZones.map((z) => (
            <Row key={z.id} item={z} note={<>Informational: {observed.get(z.id) ?? 0} events recorded at cameras here. <Link to="/map" className="text-primary hover:underline">Environment Map</Link></>} />
          ))}
        </ul>
      </section>

      <section aria-label="Operator safeguards" className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-semibold">Operator safeguards <span className="font-mono text-xs font-normal text-muted-foreground">{safeguards.length}</span></h3>
          <p className="text-xs text-muted-foreground">How this demo already keeps decisions with a human. Described from existing behaviour, not invented. No change history is kept.</p>
        </div>
        <ul className="grid gap-3 @min-[900px]:grid-cols-2">
          {safeguards.map((s) => <Row key={s.id} item={s} />)}
        </ul>
      </section>
    </div>
  )
}

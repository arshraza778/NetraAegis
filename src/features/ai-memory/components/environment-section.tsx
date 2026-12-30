import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { formatDate, formatTime } from '@/lib/format'

import type { EnvironmentItem, EnvironmentKind } from '../types'
import { SimulatedBadge } from './shared'

const SECTIONS: { kind: EnvironmentKind; title: string; blurb: string }[] = [
  { kind: 'zone', title: 'Known zones', blurb: 'Named areas of the simulated site.' },
  { kind: 'camera', title: 'Known cameras', blurb: 'Where each camera stands and what it covers.' },
  { kind: 'entrance', title: 'Entrances and exits', blurb: 'Points of entry, each covered by an existing camera.' },
  { kind: 'route', title: 'Routes', blurb: 'Declared paths between zones.' },
  { kind: 'relationship', title: 'Relationships', blurb: 'Cameras whose zones a declared route joins (derived, not observed).' },
]

function Card({ item }: { item: EnvironmentItem }) {
  return (
    <li data-testid="env-item" data-kind={item.kind} className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3.5">
      <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
        <h4 className="min-w-0 flex-1 text-sm font-medium">{item.title}</h4>
        <Badge variant={item.basis === 'declared' ? 'muted' : 'subtle'} title={item.basis === 'declared' ? 'Listed in the simulated records' : 'Computed from declared facts'}>
          {item.basis === 'declared' ? 'Declared' : 'Derived'}
        </Badge>
        <SimulatedBadge />
      </div>
      <p className="text-xs text-muted-foreground">{item.summary}</p>
      <dl className="divide-y divide-border rounded-lg border border-border text-xs">
        {item.facts.map((fact) => (
          <div key={fact.label} className="flex items-baseline justify-between gap-4 px-2.5 py-1.5">
            <dt className="shrink-0 text-muted-foreground">{fact.label}</dt>
            <dd className="text-right">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <p data-testid="env-observed">
          {item.lastObserved !== undefined
            ? <>Last observed <time className="font-mono text-foreground" dateTime={new Date(item.lastObserved).toISOString()}>{formatDate(item.lastObserved)} {formatTime(item.lastObserved)}</time> · {item.observations} events</>
            : item.observationNote ?? 'No events recorded in the selected dates.'}
        </p>
        <p>Source: {item.source}</p>
        {item.link && <Link to={item.link.to} className="text-primary hover:underline">{item.link.label}</Link>}
      </div>
    </li>
  )
}

export function EnvironmentSection({ items }: { items: EnvironmentItem[] }) {
  if (!items.length) {
    return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground" data-testid="env-empty">No environmental memory matches these filters.</p>
  }
  return (
    <div className="flex flex-col gap-7">
      {SECTIONS.map((section) => {
        const list = items.filter((i) => i.kind === section.kind)
        if (!list.length) return null
        return (
          <section key={section.kind} aria-label={section.title} data-testid={`env-section-${section.kind}`} className="flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold">{section.title} <span className="font-mono text-xs font-normal text-muted-foreground">{list.length}</span></h3>
              <p className="text-xs text-muted-foreground">{section.blurb}</p>
            </div>
            <ul className="grid gap-3 @min-[820px]:grid-cols-2 @min-[1250px]:grid-cols-3">
              {list.map((item) => <Card key={item.id} item={item} />)}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, CircleHelp, Gauge, Images, Minus, Route, Shirt, Video, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getCamera } from '@/features/dashboard/data/demo-data'
import { STATUS_META } from '@/features/dashboard/lib/presentation'
import { formatDate, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { ConfidenceMeter } from './components/confidence-meter'
import { CrossCameraTimeline } from './components/cross-camera-timeline'
import { IdentityNotice } from './components/identity-notice'
import { PersonThumbnail } from './components/person-thumbnail'
import { COLOR_HEX, itemLabel, SLOT_LABELS } from './lib/appearance'
import { confidenceTone } from './lib/presentation'
import { lookalikeCount, sightingConfidence, VISIBILITY_META } from './lib/search-engine'
import { useSearchResults } from './lib/use-search-results'
import { personSearchActions as actions } from './store'
import type { ClothingItem, SearchResult } from './types'

function Panel({ title, icon: Icon, children, className, label }: { title: string; icon: typeof Shirt; children: React.ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label ?? title} className={cn('min-w-0 rounded-xl border border-border bg-card p-4', className)}>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" /> {title}
      </h2>
      {children}
    </section>
  )
}

const Swatch = ({ item }: { item: ClothingItem }) => (
  <span className="size-3 shrink-0 rounded-sm border border-white/15" style={{ background: item.color ? COLOR_HEX[item.color] : 'transparent' }} aria-hidden />
)

/** Detail view of one possible match: evidence, appearance, timeline, uncertainty. */
export function MatchDetailPage() {
  const { matchId } = useParams()
  const navigate = useNavigate()
  const results = useSearchResults('confidence')
  const index = results.findIndex((r) => r.subject.id === matchId)
  const result = results[index]

  useEffect(() => {
    if (matchId) actions.select(matchId)
  }, [matchId])

  if (!result) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <h1 className="text-base font-semibold">This result isn’t in the current search</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            The search may have been cleared, or the filters no longer include this possible match.
          </p>
          <Button asChild className="mt-4">
            <Link to="/search">
              <ArrowLeft /> Back to Person Search
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const go = (offset: number) => {
    const next = results[(index + offset + results.length) % results.length]
    navigate(`/search/match/${next.subject.id}`, { replace: true })
  }

  return (
    <div className="@container mx-auto w-full max-w-[1400px] p-4 @min-[700px]:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/search">
            <ArrowLeft /> Back to results
          </Link>
        </Button>
        <div className="ml-auto flex items-center gap-1.5">
          <Badge variant="warning" className="font-mono text-[10px] tracking-wide">DEMO / SIMULATED</Badge>
          <Button variant="outline" size="icon-sm" onClick={() => go(-1)} disabled={results.length < 2} aria-label="Previous result">
            <ChevronLeft />
          </Button>
          <span className="px-1 font-mono text-xs text-muted-foreground tabular-nums" data-testid="result-position">
            {index + 1} / {results.length}
          </span>
          <Button variant="outline" size="icon-sm" onClick={() => go(1)} disabled={results.length < 2} aria-label="Next result">
            <ChevronRight />
          </Button>
        </div>
      </div>

      <MatchDetail key={result.subject.id} result={result} rank={index + 1} />
    </div>
  )
}

function MatchDetail({ result: r, rank }: { result: SearchResult; rank: number }) {
  const [selectedId, setSelectedId] = useState(r.primary.id)
  const selected = r.subject.sightings.find((s) => s.id === selectedId) ?? r.primary
  const camera = getCamera(selected.cameraId)
  const inFilterIds = useMemo(() => new Set(r.inFilter.map((s) => s.id)), [r.inFilter])
  const confidenceOf = (s: typeof selected) => sightingConfidence(r.matchScore, s)
  const tone = confidenceTone(r.confidence)
  const a = r.subject.appearance
  const slots: ClothingItem[] = [a.upper, a.lower, a.footwear, ...a.accessories]
  const cameraIds = [...new Set(r.subject.sightings.map((s) => s.cameraId))]
  const lookalikes = slots.map((item) => ({ item, n: lookalikeCount(r.subject.id, item) })).filter((x) => x.n > 0)
  const visibilities = [...new Set(r.subject.sightings.map((s) => s.visibility).filter((v) => v !== 'clear'))]
  const strong = r.terms.filter((t) => t.score >= 1)
  const partial = r.terms.filter((t) => t.score > 0 && t.score < 1)
  const missing = r.terms.filter((t) => t.score === 0)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">
            Possible match #{rank} · simulated track <span className="font-mono">{r.subject.id.toUpperCase()}</span>
          </p>
          <h1 className="text-lg font-semibold">Possible visual match: not a confirmed identity</h1>
        </div>
        <div className="text-right">
          <ConfidenceMeter value={r.confidence} />
          <p className={cn('text-[11px]', tone.text)}>{tone.label}</p>
        </div>
      </div>

      <IdentityNotice compact className="mb-4" />

      <div className="grid gap-4 @min-[1000px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Evidence */}
        <Panel title="Evidence thumbnails" icon={Images} label="Evidence" className="self-start">
          <div className="grid gap-4 @min-[560px]:grid-cols-[minmax(0,240px)_1fr]">
            <PersonThumbnail appearance={a} sighting={selected} className="mx-auto w-full max-w-[240px]" />
            <div className="min-w-0 space-y-3">
              <dl className="divide-y divide-border rounded-lg border border-border text-sm" data-testid="selected-evidence">
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-muted-foreground">Camera</dt>
                  <dd className="flex min-w-0 items-center gap-1.5 truncate">
                    <span className={cn('size-1.5 shrink-0 rounded-full', camera && STATUS_META[camera.status].dot)} />
                    <span className="font-mono text-xs">{camera?.id}</span> {camera?.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="font-mono text-xs">{formatTime(selected.timestamp)} · {formatDate(selected.timestamp)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="truncate text-right text-xs">{camera?.location}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-muted-foreground">View quality</dt>
                  <dd className="text-xs">{VISIBILITY_META[selected.visibility].label}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="text-muted-foreground">Similarity in this frame</dt>
                  <dd><ConfidenceMeter value={confidenceOf(selected)} compact /></dd>
                </div>
              </dl>
              <Button asChild size="sm" className="w-full">
                <Link to={`/cameras/${selected.cameraId}`}>
                  <Video /> Open {selected.cameraId} live view
                </Link>
              </Button>
              <p className="text-[11px] text-muted-foreground">Frames are simulated placeholders with a faceless silhouette, not recorded footage.</p>
            </div>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="listbox" aria-label="Evidence frames">
            {r.subject.sightings.map((s) => (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={s.id === selected.id}
                onClick={() => setSelectedId(s.id)}
                aria-label={`Evidence ${s.cameraId} at ${formatTime(s.timestamp)}`}
                className={cn(
                  'w-20 shrink-0 rounded-md p-0.5 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  s.id === selected.id ? 'bg-primary' : 'bg-transparent hover:bg-border',
                  !inFilterIds.has(s.id) && 'opacity-60',
                )}
              >
                <PersonThumbnail appearance={a} sighting={s} />
              </button>
            ))}
          </div>
        </Panel>

        <div className="min-w-0 space-y-4">
          {/* Appearance */}
          <Panel title="Appearance information" icon={Shirt}>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {slots.map((item) => {
                const term = r.terms.find((t) => t.observed === item)
                return (
                  <li key={`${item.slot}-${item.garment}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="w-24 shrink-0 text-xs text-muted-foreground">{SLOT_LABELS[item.slot]}</span>
                    <Swatch item={item} />
                    <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                      <span className="capitalize">{itemLabel(item)}</span>
                      {term && (
                        <span className={cn('text-[11px]', term.score >= 1 ? 'text-success' : 'text-warning')}>
                          {term.score >= 1 ? 'matches' : 'similar to'} “{term.label}”
                        </span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-[11px] text-muted-foreground">Observed clothing is simulated. Faces, age, gender and other personal traits are not assessed.</p>
          </Panel>

          {/* Confidence */}
          <Panel title="Confidence & uncertainty" icon={Gauge} label="Confidence and uncertainty">
            <div className="space-y-3 text-[13px]">
              <p className="text-muted-foreground">
                The <span className={tone.text}>{Math.round(r.confidence * 100)}%</span> score is a simulated measure of how similar the clothing looks in the clearest frame. It is not the probability that this is the person you are looking for.
              </p>
              <div>
                <p className="mb-1 text-xs font-medium">What supports the match</p>
                <ul className="space-y-1">
                  {strong.map((t) => (
                    <li key={t.label} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-success" /> “{t.label}” matches the observed {itemLabel(t.observed!)}</li>
                  ))}
                  {partial.map((t) => (
                    <li key={t.label} className="flex gap-2"><Minus className="mt-0.5 size-3.5 shrink-0 text-warning" /> “{t.label}” is only similar to the observed {itemLabel(t.observed!)}</li>
                  ))}
                  {strong.length + partial.length === 0 && <li className="text-muted-foreground">No requested item matched exactly.</li>}
                </ul>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium">What limits certainty</p>
                <ul className="space-y-1 text-muted-foreground">
                  {missing.map((t) => (
                    <li key={t.label} className="flex gap-2"><X className="mt-0.5 size-3.5 shrink-0 text-destructive" /> “{t.label}” was not observed</li>
                  ))}
                  {visibilities.map((v) => (
                    <li key={v} className="flex gap-2"><CircleHelp className="mt-0.5 size-3.5 shrink-0" /> {VISIBILITY_META[v].label}: {VISIBILITY_META[v].note}</li>
                  ))}
                  {lookalikes.map(({ item, n }) => (
                    <li key={itemLabel(item)} className="flex gap-2">
                      <CircleHelp className="mt-0.5 size-3.5 shrink-0" /> {n} other {n === 1 ? 'track shows' : 'tracks show'} a {itemLabel(item)} too: common clothing is weak evidence
                    </li>
                  ))}
                  <li className="flex gap-2"><CircleHelp className="mt-0.5 size-3.5 shrink-0" /> Clothing can be shared, swapped or changed; it cannot establish identity.</li>
                </ul>
              </div>
            </div>
          </Panel>

          {/* Related cameras */}
          <Panel title="Related cameras" icon={Video}>
            <div className="flex flex-wrap gap-1.5">
              {cameraIds.map((id) => {
                const c = getCamera(id)
                return (
                  <Link
                    key={id}
                    to={`/cameras/${id}`}
                    aria-label={`Open camera ${id}, ${c?.name}`}
                    className="flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs hover:border-primary/50 hover:bg-primary-subtle"
                  >
                    <Video className="size-3.5 text-primary" />
                    <span className="font-mono text-[11px]">{id}</span>
                    <span className="text-muted-foreground">{c?.name}</span>
                    {c && <span className={cn('size-1.5 rounded-full', STATUS_META[c.status].dot)} title={STATUS_META[c.status].label} />}
                  </Link>
                )
              })}
            </div>
          </Panel>
        </div>
      </div>

      <Panel title={`Cross-camera timeline · ${r.subject.sightings.length} appearances on ${cameraIds.length} cameras`} icon={Route} label="Cross-camera timeline" className="mt-4">
        <CrossCameraTimeline
          sightings={r.subject.sightings}
          inFilterIds={inFilterIds}
          selectedId={selected.id}
          confidenceOf={confidenceOf}
          onSelect={setSelectedId}
        />
      </Panel>
    </>
  )
}

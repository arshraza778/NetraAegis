import { useMemo } from 'react'
import { Camera, Eraser, ImageIcon, Info, Loader2, Search, Shirt, Type } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { CameraZone } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

import { parseDescription } from '../lib/appearance'
import { canSearch, DEFAULT_FILTERS, personSearchActions as actions, usePersonSearch } from '../store'
import type { SearchMethod, TimeRangePreset } from '../types'
import { CameraPicker } from './camera-picker'
import { ImageDropzone } from './image-dropzone'

const EXAMPLES = [
  'Person wearing a black jacket, blue jeans and white shoes.',
  'Red t-shirt, grey shorts and a white cap',
  'Yellow jacket carrying a yellow bag',
]

const RANGES: { value: TimeRangePreset; label: string }[] = [
  { value: '1h', label: 'Last 1h' },
  { value: '6h', label: 'Last 6h' },
  { value: '24h', label: 'Last 24h' },
  { value: 'custom', label: 'Custom' },
]

const CONFIDENCE_OPTIONS = [
  { value: 0, label: 'Any similarity' },
  { value: 0.5, label: '50% and above' },
  { value: 0.7, label: '70% and above' },
  { value: 0.85, label: '85% and above' },
]

const fieldLabel = 'mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground'
const selectClass =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

/** Local datetime string for <input type="datetime-local"> */
const toLocalInput = (ts: number) => {
  const d = new Date(ts - new Date(ts).getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}

export function SearchPanel() {
  const method = usePersonSearch((s) => s.method)
  const description = usePersonSearch((s) => s.description)
  const image = usePersonSearch((s) => s.image)
  const filters = usePersonSearch((s) => s.filters)
  const status = usePersonSearch((s) => s.status)
  const submitted = usePersonSearch((s) => s.submitted)
  const searching = status === 'searching'
  const ready = canSearch({ method, description, image })
  const parsed = useMemo(() => parseDescription(description), [description])
  const filtersChanged = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS)
  const hasAnything = description.length > 0 || image !== null || submitted !== null || filtersChanged
  const customInvalid =
    filters.range === 'custom' && filters.from !== '' && filters.to !== '' && new Date(filters.from) > new Date(filters.to)

  const setRange = (range: TimeRangePreset) => {
    if (range === 'custom' && !filters.from) {
      const now = Date.now()
      actions.setFilters({ range, from: toLocalInput(now - 6 * 3_600_000), to: toLocalInput(now) })
    } else actions.setFilters({ range })
  }

  return (
    <form
      aria-label="Person search"
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!customInvalid) actions.submit()
      }}
    >
      {/* Method */}
      <div role="tablist" aria-label="Search method" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {(
          [
            { value: 'image', label: 'Image', icon: ImageIcon },
            { value: 'description', label: 'Description', icon: Type },
          ] as { value: SearchMethod; label: string; icon: typeof ImageIcon }[]
        ).map((m) => (
          <button
            key={m.value}
            type="button"
            role="tab"
            aria-selected={method === m.value}
            onClick={() => actions.setMethod(m.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              method === m.value ? 'bg-card font-medium text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <m.icon className="size-4" /> {m.label}
          </button>
        ))}
      </div>

      {method === 'image' && (
        <div>
          <p className={fieldLabel}>
            <ImageIcon className="size-3.5" /> Reference photo
          </p>
          <ImageDropzone image={image} onChange={actions.setImage} />
          <p className="mt-2 flex gap-1.5 text-[11px] leading-snug text-muted-foreground">
            <Info className="mt-px size-3 shrink-0" />
            Demo: the photo is not analysed. A scripted clothing profile stands in for image matching, and no faces are compared.
          </p>
        </div>
      )}

      <div>
        <label htmlFor="ps-description" className={fieldLabel}>
          <Shirt className="size-3.5" /> {method === 'image' ? 'Clothing details (optional, refines the photo)' : 'Clothing & appearance'}
        </label>
        <textarea
          id="ps-description"
          value={description}
          onChange={(e) => actions.setDescription(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              if (!customInvalid) actions.submit()
            }
          }}
          rows={3}
          placeholder="e.g. Person wearing a black jacket, blue jeans and white shoes."
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        {description.trim() ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-1" aria-label="Recognised clothing terms">
            {parsed.terms.map((t) => (
              <span key={t.label} className="rounded bg-primary-subtle px-1.5 py-0.5 text-[11px] text-accent-foreground">
                {t.label}
              </span>
            ))}
            {parsed.terms.length === 0 && <span className="text-[11px] text-warning">No clothing items recognised yet. Try “blue jeans” or “black jacket”.</span>}
            {parsed.ignored.length > 0 && (
              <span className="text-[11px] text-muted-foreground">Not used: {parsed.ignored.slice(0, 4).join(', ')}</span>
            )}
          </div>
        ) : (
          method === 'description' && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => actions.setDescription(ex)}
                  className="rounded-full border border-border px-2 py-0.5 text-left text-[11px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  {ex}
                </button>
              ))}
            </div>
          )
        )}
      </div>

      {/* Filters */}
      <fieldset className="space-y-4 border-t border-border pt-4">
        <legend className="sr-only">Filters</legend>
        <div>
          <p className={fieldLabel} id="ps-range-label">Date & time range</p>
          <div role="radiogroup" aria-labelledby="ps-range-label" className="grid grid-cols-4 gap-1">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                role="radio"
                aria-checked={filters.range === r.value}
                onClick={() => setRange(r.value)}
                className={cn(
                  'rounded-md border px-1 py-1.5 text-xs whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  filters.range === r.value ? 'border-primary bg-primary-subtle text-foreground' : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {r.value === 'custom' ? r.label : `${r.label}`}
              </button>
            ))}
          </div>
          {filters.range === 'custom' && (
            <div className="mt-2 grid grid-cols-1 gap-2 @min-[300px]:grid-cols-2">
              <label className="text-[11px] text-muted-foreground">
                From
                <input
                  type="datetime-local"
                  value={filters.from}
                  onChange={(e) => actions.setFilters({ from: e.target.value })}
                  className={cn(selectClass, 'mt-0.5 px-2 text-xs [color-scheme:dark]')}
                  aria-label="From date and time"
                />
              </label>
              <label className="text-[11px] text-muted-foreground">
                To
                <input
                  type="datetime-local"
                  value={filters.to}
                  onChange={(e) => actions.setFilters({ to: e.target.value })}
                  className={cn(selectClass, 'mt-0.5 px-2 text-xs [color-scheme:dark]')}
                  aria-label="To date and time"
                />
              </label>
              {customInvalid && (
                <p role="alert" className="col-span-full text-xs text-destructive">
                  “From” must be before “To”.
                </p>
              )}
            </div>
          )}
        </div>

        <div>
          <p className={fieldLabel}>
            <Camera className="size-3.5" /> Cameras
          </p>
          <CameraPicker value={filters.cameraIds} onChange={(cameraIds) => actions.setFilters({ cameraIds })} />
        </div>

        <div className="grid grid-cols-1 gap-3 @min-[300px]:grid-cols-2">
          <label className="block">
            <span className={fieldLabel}>Location / zone</span>
            <select
              value={filters.zone}
              onChange={(e) => actions.setFilters({ zone: e.target.value as CameraZone | 'all' })}
              className={selectClass}
              aria-label="Location or zone"
            >
              <option value="all">All zones</option>
              {(Object.keys(ZONE_LABELS) as CameraZone[]).map((z) => (
                <option key={z} value={z}>
                  {ZONE_LABELS[z]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={fieldLabel}>Minimum similarity</span>
            <select
              value={filters.minConfidence}
              onChange={(e) => actions.setFilters({ minConfidence: Number(e.target.value) })}
              className={selectClass}
              aria-label="Minimum similarity"
            >
              {CONFIDENCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {submitted && <p className="text-[11px] text-muted-foreground">Filters update the current results instantly.</p>}
      </fieldset>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={!ready || searching || customInvalid}>
          {searching ? <Loader2 className="motion-safe:animate-spin" /> : <Search />}
          {searching ? 'Searching…' : 'Search footage'}
        </Button>
        <Button type="button" variant="outline" onClick={actions.clear} disabled={!hasAnything && !searching}>
          <Eraser /> Clear
        </Button>
      </div>
      {!ready && !searching && (
        <p className="-mt-3 text-[11px] text-muted-foreground">
          {method === 'image' ? 'Upload a photo to search.' : 'Describe clothing to search.'}
        </p>
      )}
    </form>
  )
}

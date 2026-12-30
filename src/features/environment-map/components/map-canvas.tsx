import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlaskConical, Minus, Plus, Scan } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DEMO_CAMERAS, DEMO_SOCIETY } from '@/features/dashboard/data/demo-data'
import { STATUS_META } from '@/features/dashboard/lib/presentation'
import { cn } from '@/lib/utils'

import { AREAS, CANVAS, CONNECTIONS, LAYOUT_DISCLAIMER, PORTALS, STRUCTURES } from '../data/layout'
import { isCameraShown, summariseCoverage } from '../lib/coverage'
import {
  INITIAL_VIEW,
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
  centreView,
  coveragePath,
  coverageRadius,
  panView,
  rectCentre,
  viewBoxFor,
  zoomView,
} from '../lib/geometry'
import type { ConnectionKind, MapArea, MapFilters, Point, Selection, ViewState } from '../types'
import { CameraSymbol, GapBadge, PortalSymbol, RestrictedBadge } from './symbols'

const areaById = new Map(AREAS.map((a) => [a.id, a]))

const ROUTE_STYLE: Record<ConnectionKind, { stroke: string; width: number; dash?: string }> = {
  vehicle: { stroke: 'rgb(167 139 250 / 0.55)', width: 1.8 },
  pedestrian: { stroke: 'rgb(125 211 252 / 0.6)', width: 1.1, dash: '3 2.5' },
  patrol: { stroke: 'rgb(251 191 36 / 0.7)', width: 1.2, dash: '1 3' },
}

const routePoints = (from: MapArea, to: MapArea, via: Point[] = []) =>
  [rectCentre(from.rect), ...via, rectCentre(to.rect)].map((p) => `${p.x},${p.y}`).join(' ')

interface MapCanvasProps {
  filters: MapFilters
  selection: Selection | null
  onSelect: (selection: Selection | null) => void
  onOpenCamera: (cameraId: string) => void
}

/** The simulated site plan: areas, coverage wedges, routes, entrances/exits and camera markers. */
export function MapCanvas({ filters, selection, onSelect, onOpenCamera }: MapCanvasProps) {
  const [view, setView] = useState<ViewState>(INITIAL_VIEW)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<{ x: number; y: number; moved: boolean; id: number } | null>(null)
  const justDragged = useRef(false)

  const box = viewBoxFor(view)
  const k = 1 / Math.sqrt(view.scale) // keeps markers readable without growing too large when zoomed
  const { layers } = filters

  const selectedCamera = selection?.kind === 'camera' ? DEMO_CAMERAS.find((c) => c.id === selection.id) : undefined
  const selectedAreaId = selection?.kind === 'area' ? selection.id : null
  const selectedPortalId = selection?.kind === 'portal' ? selection.id : null

  const coverageGaps = useMemo(
    () => new Set(AREAS.filter((a) => summariseCoverage(a, DEMO_CAMERAS).state === 'gap').map((a) => a.id)),
    [],
  )

  /* ---- zoom / pan ---------------------------------------------------------------- */

  const zoomBy = useCallback((factor: number, anchor?: Point) => setView((v) => zoomView(v, factor, anchor)), [])
  const reset = useCallback(() => setView(INITIAL_VIEW), [])

  // Keep a selection from another panel in view once zoomed in
  const focus: Point | null = selectedCamera
    ? selectedCamera.map
    : selectedAreaId
      ? rectCentre(areaById.get(selectedAreaId)!.rect)
      : null
  /** Button / keyboard zoom keeps the selected item where it is on screen, so it stays in view. */
  const zoomStep = (factor: number) => zoomBy(factor, focus ?? undefined)
  const focusKey = focus ? `${focus.x},${focus.y}` : ''
  const [lastFocusKey, setLastFocusKey] = useState(focusKey)
  if (focusKey !== lastFocusKey) {
    // Adjust state during render (rather than in an effect) when the selection changes
    setLastFocusKey(focusKey)
    if (focus && view.scale > 1) setView(centreView(view, focus))
  }

  // Ctrl/⌘ + wheel zooms under the cursor. A native listener lets us cancel browser page-zoom.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const rect = svg.getBoundingClientRect()
      setView((v) => {
        const b = viewBoxFor(v)
        const anchor = { x: b.x + ((e.clientX - rect.left) / rect.width) * b.w, y: b.y + ((e.clientY - rect.top) / rect.height) * b.h }
        return zoomView(v, e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, anchor)
      })
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [])

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    justDragged.current = false
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }
  }
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current
    if (!drag || view.scale <= 1) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    if (!drag.moved) {
      drag.moved = true
      e.currentTarget.setPointerCapture(drag.id) // capture only once it is a real drag, so clicks still reach markers
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const unit = box.w / rect.width
    drag.x = e.clientX
    drag.y = e.clientY
    setView((v) => panView(v, -dx * unit, -dy * unit))
  }
  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.moved) {
      justDragged.current = true
      if (e.currentTarget.hasPointerCapture(dragRef.current.id)) e.currentTarget.releasePointerCapture(dragRef.current.id)
    }
    dragRef.current = null
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === '+' || e.key === '=') zoomStep(ZOOM_STEP)
    else if (e.key === '-' || e.key === '_') zoomStep(1 / ZOOM_STEP)
    else if (e.key === '0') reset()
    else if (e.target === e.currentTarget && e.key.startsWith('Arrow')) {
      e.preventDefault()
      const step = 24 / view.scale
      setView((v) =>
        panView(v, e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0),
      )
    }
  }

  /** Marker activation: first click selects, clicking the selected camera opens its page. */
  const activate = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation() // don't let the background "deselect" handler see this click
    if (justDragged.current) return
    fn()
  }
  const keyActivate = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      e.stopPropagation()
      fn()
    }
  }

  const visibleAreas = AREAS.filter((a) => (a.restricted ? layers.restricted : layers.zones))

  return (
    <div
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Environment map. Use plus and minus to zoom, arrow keys to pan, zero to reset."
      className="overflow-hidden rounded-xl border border-border bg-[#0b0b11] outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-3 py-2">
        <p className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-amber-300">
          <FlaskConical className="size-3.5 shrink-0" />
          <span className="truncate">SIMULATED LAYOUT — not a real architectural map</span>
        </p>
        <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label="Zoom controls">
          <Button variant="ghost" size="icon-sm" onClick={() => zoomStep(1 / ZOOM_STEP)} disabled={view.scale <= MIN_ZOOM} aria-label="Zoom out" title="Zoom out (−)">
            <Minus />
          </Button>
          <span className="w-11 text-center text-[11px] font-medium text-muted-foreground tabular-nums" aria-live="polite">
            {Math.round(view.scale * 100)}%
          </span>
          <Button variant="ghost" size="icon-sm" onClick={() => zoomStep(ZOOM_STEP)} disabled={view.scale >= MAX_ZOOM} aria-label="Zoom in" title="Zoom in (+)">
            <Plus />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={reset} disabled={view.scale === 1} aria-label="Reset zoom" title="Reset view (0)">
            <Scan />
          </Button>
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        className={cn('block h-auto w-full touch-pan-y select-none', view.scale > 1 && 'cursor-grab active:cursor-grabbing')}
        role="group"
        aria-label={`${LAYOUT_DISCLAIMER}: ${DEMO_SOCIETY.name} with ${DEMO_CAMERAS.length} cameras`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={() => {
          if (justDragged.current) return
          onSelect(null)
        }}
      >
        <defs>
          <pattern id="em-parking" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 8 L8 0" stroke="var(--input)" strokeWidth="1" />
          </pattern>
          <pattern id="em-restricted" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 6 L6 0" stroke="rgb(239 68 68 / 0.32)" strokeWidth="1" />
          </pattern>
          <pattern id="em-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0 L0 0 0 20" fill="none" stroke="rgb(255 255 255 / 0.025)" strokeWidth="0.5" />
          </pattern>
        </defs>

        {/* Drawing surface (also the click target for "deselect") */}
        <rect x="0" y="0" width={CANVAS.width} height={CANVAS.height} fill="url(#em-grid)" />

        {/* Boundary wall, gate openings and ring road */}
        <rect x="10" y="10" width="380" height="260" rx="12" fill="#0d0d13" stroke="var(--input)" strokeWidth="2" />
        <rect x="180" y="264" width="40" height="10" fill="#0b0b11" />
        <rect x="318" y="4" width="26" height="10" fill="#0b0b11" />
        <rect x="34" y="36" width="332" height="200" rx="18" fill="none" stroke="#1b1b25" strokeWidth="12" />
        <rect x="194" y="236" width="12" height="34" fill="#1b1b25" />
        <rect x="325" y="10" width="12" height="28" fill="#1b1b25" />

        {/* Site structures */}
        {STRUCTURES.map((s) => {
          const style =
            s.kind === 'water'
              ? { fill: 'rgb(56 189 248 / 0.12)', stroke: 'rgb(56 189 248 / 0.35)', text: 'rgb(125 211 252 / 0.8)' }
              : s.kind === 'green'
                ? { fill: 'rgb(34 197 94 / 0.08)', stroke: 'rgb(34 197 94 / 0.3)', text: 'rgb(134 239 172 / 0.75)' }
                : s.kind === 'parking'
                  ? { fill: 'url(#em-parking)', stroke: '#2a2a36', text: 'var(--muted-foreground)' }
                  : s.kind === 'ramp'
                    ? { fill: '#171720', stroke: '#2a2a36', text: 'var(--muted-foreground)' }
                    : { fill: '#171720', stroke: '#2a2a36', text: 'var(--muted-foreground)' }
          const labelY = s.kind === 'green' || s.kind === 'parking' ? s.y + s.h - 6 : s.y + s.h / 2 + 3
          return (
            <g key={s.id} pointerEvents="none">
              <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.kind === 'building' ? 4 : 6} fill={style.fill} stroke={style.stroke} strokeDasharray={s.kind === 'ramp' ? '3 2' : undefined} />
              <text x={s.x + s.w / 2} y={labelY} textAnchor="middle" fontSize={(s.kind === 'ramp' ? 6.5 : 7.5) * k} fill={style.text}>
                {s.label}
              </text>
            </g>
          )
        })}

        {/* Zones */}
        {visibleAreas.map((area) => {
          const selected = area.id === selectedAreaId
          const gap = coverageGaps.has(area.id)
          const { x, y, w, h } = area.rect
          const restricted = !!area.restricted
          return (
            <g
              key={area.id}
              role="button"
              tabIndex={0}
              aria-label={`${restricted ? 'Restricted zone' : 'Zone'}: ${area.label}${gap ? ', no live camera' : ''}`}
              aria-pressed={selected}
              onClick={activate(() => onSelect({ kind: 'area', id: area.id }))}
              onKeyDown={keyActivate(() => onSelect({ kind: 'area', id: area.id }))}
              className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-white"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <rect
                    x={x} y={y} width={w} height={h} rx="5"
                    fill={restricted ? 'url(#em-restricted)' : selected ? 'rgb(139 92 246 / 0.14)' : 'rgb(139 92 246 / 0.05)'}
                    stroke={restricted ? 'var(--destructive)' : gap ? 'var(--warning)' : 'var(--primary)'}
                    strokeOpacity={selected ? 1 : restricted ? 0.75 : 0.4}
                    strokeWidth={selected ? 1.6 : 0.9}
                    strokeDasharray={restricted ? '4 2' : '2 2'}
                  />
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="font-medium">{area.label}</span>
                  <span className="text-muted-foreground">{restricted ? ' · restricted' : ''}</span>
                </TooltipContent>
              </Tooltip>
              <text
                x={x + 4}
                y={area.labelAnchor === 'bottom' ? y + h - 4 : y + 9}
                fontSize={5.8 * k}
                fontWeight="600"
                letterSpacing="0.2"
                fill={restricted ? 'rgb(252 165 165)' : 'rgb(196 181 253 / 0.85)'}
                pointerEvents="none"
              >
                {(area.shortLabel ?? area.label).toUpperCase()}
              </text>
              {restricted && (
                <g transform={`translate(${x + w - 7} ${y + h - 7}) scale(${k})`} pointerEvents="none">
                  <RestrictedBadge />
                </g>
              )}
              {gap && (
                <g transform={`translate(${x + w - 7} ${y + 7}) scale(${k})`} pointerEvents="none">
                  <GapBadge />
                </g>
              )}
            </g>
          )
        })}

        {/* Connections between areas */}
        {layers.connections && (
          <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {CONNECTIONS.map((c) => {
              const from = areaById.get(c.from)
              const to = areaById.get(c.to)
              if (!from || !to) return null
              const style = ROUTE_STYLE[c.kind]
              const active = selectedAreaId === c.from || selectedAreaId === c.to
              return (
                <polyline
                  key={c.id}
                  points={routePoints(from, to, c.via)}
                  stroke={active ? '#fff' : style.stroke}
                  strokeOpacity={active ? 0.85 : 1}
                  strokeWidth={active ? style.width + 0.6 : style.width}
                  strokeDasharray={style.dash}
                >
                  <title>{c.label}</title>
                </polyline>
              )
            })}
          </g>
        )}

        {/* Coverage areas — drawn from each camera's existing map position and heading */}
        {layers.coverage && (
          <g pointerEvents="none">
            {DEMO_CAMERAS.filter((c) => filters.statuses[c.status]).map((camera) => {
              const isSelected = selectedCamera?.id === camera.id
              const path = coveragePath(camera.map, coverageRadius(camera))
              if (camera.status === 'offline') {
                return <path key={camera.id} d={path} fill="none" stroke="var(--muted-foreground)" strokeOpacity={isSelected ? 0.9 : 0.5} strokeWidth="0.8" strokeDasharray="2 2" />
              }
              const tone = camera.status === 'alert' ? '245 158 11' : '139 92 246'
              return (
                <path
                  key={camera.id}
                  d={path}
                  fill={`rgb(${tone} / ${isSelected ? 0.34 : 0.15})`}
                  stroke={`rgb(${tone} / ${isSelected ? 0.95 : 0.5})`}
                  strokeWidth={isSelected ? 1.1 : 0.7}
                />
              )
            })}
          </g>
        )}

        {/* Entrances and exits */}
        {layers.portals &&
          PORTALS.map((portal) => {
            const selected = portal.id === selectedPortalId
            const camera = DEMO_CAMERAS.find((c) => c.id === portal.cameraId)
            return (
              <Tooltip key={portal.id}>
                <TooltipTrigger asChild>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`${portal.kind === 'entrance' ? 'Entrance' : 'Exit'}: ${portal.label}`}
                    aria-pressed={selected}
                    transform={`translate(${portal.x} ${portal.y}) scale(${k})`}
                    onClick={activate(() => onSelect({ kind: 'portal', id: portal.id }))}
                    onKeyDown={keyActivate(() => onSelect({ kind: 'portal', id: portal.id }))}
                    className="cursor-pointer outline-none focus-visible:[filter:drop-shadow(0_0_2.5px_#fff)]"
                  >
                    <PortalSymbol kind={portal.kind} selected={selected} />
                  </g>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="font-medium">{portal.label}</span>
                  {camera && <span className="text-muted-foreground"> · {camera.id}</span>}
                </TooltipContent>
              </Tooltip>
            )
          })}

        {/* Camera markers */}
        {layers.cameras &&
          DEMO_CAMERAS.filter((c) => isCameraShown(c, filters)).map((camera) => {
            const selected = camera.id === selectedCamera?.id
            const fill = STATUS_META[camera.status].fill
            return (
              <Tooltip key={camera.id}>
                <TooltipTrigger asChild>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`${camera.id} ${camera.name}, ${STATUS_META[camera.status].label}. ${selected ? 'Press to open camera page.' : 'Press to select.'}`}
                    aria-pressed={selected}
                    transform={`translate(${camera.map.x} ${camera.map.y}) scale(${k})`}
                    onClick={activate(() => (selected ? onOpenCamera(camera.id) : onSelect({ kind: 'camera', id: camera.id })))}
                    onKeyDown={keyActivate(() => (selected ? onOpenCamera(camera.id) : onSelect({ kind: 'camera', id: camera.id })))}
                    className="cursor-pointer outline-none focus-visible:[filter:drop-shadow(0_0_2.5px_#fff)]"
                  >
                    {(selected || camera.status === 'alert') && (
                      <circle r="12" fill={fill} opacity="0.25" pointerEvents="none">
                        <animate attributeName="r" values="10;15;10" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <CameraSymbol status={camera.status} number={camera.number} selected={selected} />
                  </g>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="font-medium">{camera.name}</span>
                  <span className="text-muted-foreground"> · {camera.id} · {STATUS_META[camera.status].label}</span>
                </TooltipContent>
              </Tooltip>
            )
          })}
      </svg>

      <p className="border-t border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground">
        Select a marker, then click it again to open the camera · Drag to pan when zoomed · Ctrl + scroll, or + / − / 0, to zoom
      </p>

    </div>
  )
}

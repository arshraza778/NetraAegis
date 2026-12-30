import { MapPin } from 'lucide-react'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

import { DEMO_CAMERAS, DEMO_SOCIETY } from '../data/demo-data'
import { STATUS_META, ZONE_LABELS } from '../lib/presentation'
import { dashboardActions, pageSize, useDashboard } from '../store'
import type { Camera } from '../types'

/* Simplified site plan in a 400×280 coordinate space. */
const BUILDINGS = [
  { label: 'Tower A', x: 55, y: 55, w: 58, h: 44 },
  { label: 'Tower B', x: 55, y: 120, w: 58, h: 44 },
  { label: 'Tower C', x: 287, y: 55, w: 58, h: 44 },
  { label: 'Tower D', x: 287, y: 120, w: 58, h: 44 },
  { label: 'Clubhouse', x: 163, y: 64, w: 74, h: 38 },
]

const FOV_RADIUS = 36
const FOV_HALF_ANGLE = 30

function fovPath({ x, y, heading }: Camera['map']) {
  const rad = (deg: number) => (deg * Math.PI) / 180
  const a1 = rad(heading - FOV_HALF_ANGLE)
  const a2 = rad(heading + FOV_HALF_ANGLE)
  const p1 = [x + FOV_RADIUS * Math.cos(a1), y + FOV_RADIUS * Math.sin(a1)]
  const p2 = [x + FOV_RADIUS * Math.cos(a2), y + FOV_RADIUS * Math.sin(a2)]
  return `M ${x} ${y} L ${p1[0]} ${p1[1]} A ${FOV_RADIUS} ${FOV_RADIUS} 0 0 1 ${p2[0]} ${p2[1]} Z`
}

export function SocietyMap() {
  const selectedId = useDashboard((s) => s.selectedCameraId)
  const layout = useDashboard((s) => s.gridLayout)
  const page = useDashboard((s) => s.gridPage)

  const size = pageSize(layout)
  const visibleIds = new Set(DEMO_CAMERAS.slice(page * size, page * size + size).map((c) => c.id))
  const selected = DEMO_CAMERAS.find((c) => c.id === selectedId)

  return (
    <section className="flex flex-col rounded-xl border border-border bg-card" aria-label="Society map">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-primary" />
          <h2 className="text-sm font-semibold">Society map</h2>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {(['online', 'alert', 'offline'] as const).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: STATUS_META[s].fill }} />
              {STATUS_META[s].label}
            </span>
          ))}
        </div>
      </header>

      <div className="@container grid grid-cols-1 gap-6 p-4 @min-[900px]:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <div>
        <svg
          viewBox="0 0 400 280"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Simplified site plan of ${DEMO_SOCIETY.name} with ${DEMO_CAMERAS.length} camera markers`}
        >
          <defs>
            <pattern id="parking-stripes" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 8 L8 0" stroke="var(--input)" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Boundary wall with gate openings */}
          <rect x="10" y="10" width="380" height="260" rx="12" fill="#0d0d13" stroke="var(--input)" strokeWidth="2" />
          <rect x="180" y="264" width="40" height="10" fill="var(--card)" />
          <rect x="318" y="6" width="26" height="10" fill="var(--card)" />

          {/* Internal ring road + gate approach */}
          <rect x="34" y="36" width="332" height="200" rx="18" fill="none" stroke="#1b1b25" strokeWidth="12" />
          <rect x="194" y="236" width="12" height="34" fill="#1b1b25" />
          <rect x="325" y="10" width="12" height="28" fill="#1b1b25" />

          {/* Buildings */}
          {BUILDINGS.map((b) => (
            <g key={b.label}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4" fill="#171720" stroke="#2a2a36" />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 3} textAnchor="middle" fontSize="8" fill="var(--muted-foreground)">
                {b.label}
              </text>
            </g>
          ))}

          {/* Pool */}
          <rect x="172" y="112" width="56" height="28" rx="6" fill="rgb(56 189 248 / 0.12)" stroke="rgb(56 189 248 / 0.35)" />
          <text x="200" y="129" textAnchor="middle" fontSize="7.5" fill="rgb(125 211 252 / 0.8)">Pool</text>

          {/* Children's park */}
          <rect x="52" y="180" width="86" height="40" rx="6" fill="rgb(34 197 94 / 0.08)" stroke="rgb(34 197 94 / 0.3)" />
          <text x="95" y="214" textAnchor="middle" fontSize="7.5" fill="rgb(134 239 172 / 0.75)">Park</text>

          {/* Visitor parking */}
          <rect x="262" y="180" width="86" height="40" rx="6" fill="url(#parking-stripes)" stroke="#2a2a36" />
          <text x="305" y="214" textAnchor="middle" fontSize="7.5" fill="var(--muted-foreground)">Visitor parking</text>

          {/* Basement ramp */}
          <rect x="184" y="160" width="32" height="18" rx="3" fill="#171720" stroke="#2a2a36" strokeDasharray="3 2" />
          <text x="200" y="172" textAnchor="middle" fontSize="6.5" fill="var(--muted-foreground)">B1</text>

          {/* Gate labels */}
          <text x="200" y="261" textAnchor="middle" fontSize="7" fill="var(--muted-foreground)">Main gate</text>
          <text x="331" y="48" textAnchor="middle" fontSize="7" fill="var(--muted-foreground)">Rear gate</text>

          {/* Field of view for the selected camera */}
          {selected && selected.status !== 'offline' && (
            <path d={fovPath(selected.map)} fill="rgb(139 92 246 / 0.18)" stroke="rgb(139 92 246 / 0.5)" strokeWidth="0.75" />
          )}

          {/* Camera markers */}
          {DEMO_CAMERAS.map((camera) => {
            const isSelected = camera.id === selectedId
            const inGrid = visibleIds.has(camera.id)
            const fill = STATUS_META[camera.status].fill
            return (
              <Tooltip key={camera.id}>
                <TooltipTrigger asChild>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label={`${camera.id} ${camera.name}, ${STATUS_META[camera.status].label}`}
                    aria-pressed={isSelected}
                    onClick={() => dashboardActions.toggleCamera(camera.id)}
                    onDoubleClick={() => dashboardActions.openViewer(camera.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        dashboardActions.toggleCamera(camera.id)
                      }
                    }}
                    className={cn('cursor-pointer outline-none [&:focus-visible>circle:last-of-type]:stroke-white')}
                    opacity={inGrid || isSelected ? 1 : 0.5}
                  >
                    {(isSelected || camera.status === 'alert') && (
                      <circle cx={camera.map.x} cy={camera.map.y} r="12" fill={fill} opacity="0.25">
                        <animate attributeName="r" values="9;14;9" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={camera.map.x}
                      cy={camera.map.y}
                      r="7.5"
                      fill={fill}
                      stroke={isSelected ? '#fff' : '#0a0a0f'}
                      strokeWidth={isSelected ? 1.5 : 1.25}
                    />
                    <text
                      x={camera.map.x}
                      y={camera.map.y + 2.6}
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="600"
                      fill={camera.status === 'alert' ? '#140c00' : '#fff'}
                      pointerEvents="none"
                    >
                      {camera.number}
                    </text>
                  </g>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="font-medium">{camera.name}</span>
                  <span className="text-muted-foreground"> · {camera.id}</span>
                </TooltipContent>
              </Tooltip>
            )
          })}
        </svg>

        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {selected ? (
            <>
              <span className="text-foreground">{selected.name}</span> selected · double-click a marker to enlarge
            </>
          ) : (
            'Click a marker to select a camera. Faded markers are on another grid page.'
          )}
        </p>
        </div>
        <CameraDirectory selectedId={selectedId} />
      </div>
    </section>
  )
}


/** Text list of every camera grouped by zone — an accessible companion to the map. */
function CameraDirectory({ selectedId }: { selectedId: string | null }) {
  const zones = Object.keys(ZONE_LABELS) as Camera['zone'][]
  return (
    <div className="@container min-w-0">
      <h3 className="mb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Camera locations</h3>
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 @min-[520px]:grid-cols-2">
        {zones.map((zone) => (
          <div key={zone}>
            <p className="mb-1 text-xs text-muted-foreground">{ZONE_LABELS[zone]}</p>
            <ul className="space-y-0.5">
              {DEMO_CAMERAS.filter((c) => c.zone === zone).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => dashboardActions.toggleCamera(c.id)}
                    onDoubleClick={() => dashboardActions.openViewer(c.id)}
                    aria-pressed={c.id === selectedId}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-accent',
                      c.id === selectedId && 'bg-primary-subtle text-accent-foreground',
                    )}
                  >
                    <span
                      className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                      style={{
                        background: STATUS_META[c.status].fill,
                        color: c.status === 'alert' ? '#140c00' : '#fff',
                      }}
                    >
                      {c.number}
                    </span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className={cn('shrink-0 text-[11px]', STATUS_META[c.status].text)}>
                      {STATUS_META[c.status].label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

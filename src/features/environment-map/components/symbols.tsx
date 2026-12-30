import { Cctv, LogIn, LogOut, ShieldAlert, TriangleAlert } from 'lucide-react'

import { STATUS_META } from '@/features/dashboard/lib/presentation'
import type { CameraStatus } from '@/features/dashboard/types'

import type { PortalKind } from '../types'

/**
 * Map symbols, drawn centred on (0, 0) so the canvas and the legend render the
 * exact same shapes. Each type has its own shape AND icon (not colour alone):
 *   camera      → round marker with a CCTV glyph and its number
 *   entrance    → rounded square with a "log in" arrow
 *   exit        → rounded square with a "log out" arrow
 *   restricted  → shield badge on a red hatched zone
 */

export function CameraSymbol({ status, number, selected = false }: { status: CameraStatus; number?: number; selected?: boolean }) {
  const fill = STATUS_META[status].fill
  const ink = status === 'alert' ? '#140c00' : '#fff'
  return (
    <g>
      <circle r="8.5" fill={fill} stroke={selected ? '#fff' : '#0a0a0f'} strokeWidth={selected ? 1.6 : 1.25} />
      <Cctv x={-5} y={-5} width={10} height={10} color={ink} strokeWidth={2.2} aria-hidden />
      {number !== undefined && (
        <g transform="translate(6.6 -6.8)">
          <circle r="4.3" fill="#0a0a0f" stroke={fill} strokeWidth="0.9" />
          <text y="1.9" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff" pointerEvents="none">
            {number}
          </text>
        </g>
      )}
      {status === 'offline' && <path d="M -6 6 L 6 -6" stroke="#0a0a0f" strokeWidth="1.6" strokeLinecap="round" />}
    </g>
  )
}

export function PortalSymbol({ kind, selected = false }: { kind: PortalKind; selected?: boolean }) {
  const entrance = kind === 'entrance'
  const Icon = entrance ? LogIn : LogOut
  return (
    <g>
      <rect
        x="-7" y="-7" width="14" height="14" rx="3.5"
        fill={entrance ? 'var(--success)' : 'var(--info)'}
        stroke={selected ? '#fff' : '#0a0a0f'}
        strokeWidth={selected ? 1.6 : 1.25}
      />
      <Icon x={-4.5} y={-4.5} width={9} height={9} color="#04110a" strokeWidth={2.6} aria-hidden />
    </g>
  )
}

export function RestrictedBadge() {
  return (
    <g>
      <circle r="5.2" fill="var(--destructive)" stroke="#0a0a0f" strokeWidth="0.9" />
      <ShieldAlert x={-3.4} y={-3.4} width={6.8} height={6.8} color="#fff" strokeWidth={2.4} aria-hidden />
    </g>
  )
}

export function GapBadge() {
  return (
    <g>
      <circle r="5.2" fill="var(--warning)" stroke="#0a0a0f" strokeWidth="0.9" />
      <TriangleAlert x={-3.4} y={-3.4} width={6.8} height={6.8} color="#140c00" strokeWidth={2.6} aria-hidden />
    </g>
  )
}

/** A symbol on its own, for the legend. */
export function SymbolSwatch({ children, size = 24 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" className="shrink-0" aria-hidden>
      {children}
    </svg>
  )
}

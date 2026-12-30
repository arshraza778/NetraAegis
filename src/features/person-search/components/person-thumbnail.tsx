import { useId } from 'react'

import { getCamera } from '@/features/dashboard/data/demo-data'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { COLOR_HEX } from '../lib/appearance'
import type { Appearance, ClothingColor, Sighting } from '../types'

const hex = (c?: ClothingColor) => (c ? COLOR_HEX[c] : '#6b6b76')

interface PersonThumbnailProps {
  appearance: Appearance
  sighting: Sighting
  /** Show camera / time overlay text */
  overlay?: boolean
  className?: string
}

/**
 * Simulated evidence frame: a faceless clothing silhouette drawn over a tinted
 * placeholder scene. It is NOT CCTV footage and contains no real person.
 */
export function PersonThumbnail({ appearance: a, sighting, overlay = true, className }: PersonThumbnailProps) {
  const uid = useId().replace(/:/g, '')
  const camera = getCamera(sighting.cameraId)
  const hue = camera?.hue ?? 260
  const dim = sighting.visibility === 'low-light'
  const far = sighting.visibility === 'distant'
  const scale = far ? 0.62 : 1
  const cx = 20 + sighting.frameX * 80
  const shorts = a.lower.garment === 'shorts' || a.lower.garment === 'skirt'
  const hooded = a.upper.garment === 'hoodie'
  const longTop = a.upper.garment === 'kurta'
  const bag = a.accessories.find((x) => x.garment === 'backpack' || x.garment === 'bag')
  const cap = a.accessories.find((x) => x.garment === 'cap' || x.garment === 'helmet')
  const top = 46 + (far ? 22 : 0)

  return (
    <div className={cn('relative aspect-[3/4] overflow-hidden rounded-md bg-black', className)} data-testid="person-thumbnail">
      <svg viewBox="0 0 120 160" className="size-full" role="img" aria-label={`Simulated frame from ${sighting.cameraId}`}>
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={`hsl(${hue} 22% ${dim ? 7 : 13}%)`} />
            <stop offset="1" stopColor={`hsl(${hue} 18% ${dim ? 4 : 8}%)`} />
          </linearGradient>
        </defs>
        <rect width="120" height="160" fill={`url(#bg-${uid})`} />
        {/* Scene hints: floor line and perspective lines */}
        <path d="M0 128 L120 120" stroke={`hsl(${hue} 20% 22%)`} strokeWidth="0.8" />
        <path d="M10 160 L45 122 M110 160 L80 120" stroke={`hsl(${hue} 20% 16%)`} strokeWidth="0.6" />

        <g
          transform={`translate(${cx} ${top}) scale(${scale}) translate(-20 0)`}
          opacity={dim ? 0.7 : 1}
          stroke="#00000080"
          strokeWidth="0.6"
        >
          {/* Bag behind the body */}
          {bag?.garment === 'backpack' && <rect x="27" y="22" width="12" height="20" rx="3" fill={hex(bag.color)} />}
          {/* Head: plain neutral shape, deliberately featureless */}
          <circle cx="20" cy="9" r="7.5" fill="#5f5f69" />
          {hooded && <path d="M11.5 12 Q20 -4 28.5 12 L27 17 L13 17 Z" fill={hex(a.upper.color)} />}
          {cap && <path d="M12.5 7 Q20 -1 27.5 7 L31 8 L12.5 8 Z" fill={hex(cap.color)} />}
          {/* Legs */}
          <rect x="12" y={longTop ? 52 : 46} width="7" height={shorts ? 14 : longTop ? 30 : 36} rx="2" fill={hex(a.lower.color)} />
          <rect x="21" y={longTop ? 52 : 46} width="7" height={shorts ? 14 : longTop ? 30 : 36} rx="2" fill={hex(a.lower.color)} />
          {shorts && (
            <>
              <rect x="13" y="60" width="5" height="22" rx="2" fill="#4c4c55" />
              <rect x="22" y="60" width="5" height="22" rx="2" fill="#4c4c55" />
            </>
          )}
          {/* Footwear */}
          <rect x="10" y="81" width="9" height="4" rx="1.5" fill={hex(a.footwear.color)} />
          <rect x="21" y="81" width="9" height="4" rx="1.5" fill={hex(a.footwear.color)} />
          {/* Torso and arms */}
          <rect x="10" y="17" width="20" height={longTop ? 38 : 31} rx="4" fill={hex(a.upper.color)} />
          <rect x="5" y="19" width="5.5" height="25" rx="2.5" fill={hex(a.upper.color)} />
          <rect x="29.5" y="19" width="5.5" height="25" rx="2.5" fill={hex(a.upper.color)} />
          {bag?.garment === 'bag' && <rect x="31" y="34" width="11" height="13" rx="2" fill={hex(bag.color)} />}
          {a.upper.garment === 'jacket' && <path d="M20 18 V47" stroke="#0000004d" strokeWidth="1" />}
          {/* Simulated detection box */}
          <rect x="1" y="-1" width="38" height="89" rx="1" fill="none" stroke="var(--primary)" strokeWidth="1.2" strokeDasharray="3 2" />
        </g>
        {dim && <rect width="120" height="160" fill="#000" opacity="0.25" />}
      </svg>

      {overlay && (
        <>
          <span className="absolute top-1 left-1 rounded bg-black/70 px-1 font-mono text-[9px] text-white/90">{sighting.cameraId}</span>
          <span className="absolute top-1 right-1 rounded bg-warning/90 px-1 font-mono text-[8px] font-semibold tracking-wide text-black">
            DEMO
          </span>
          <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 font-mono text-[9px] text-white/80">
            {formatTime(sighting.timestamp)}
          </span>
        </>
      )}
    </div>
  )
}

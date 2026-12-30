import { CameraSymbol, GapBadge, PortalSymbol, RestrictedBadge, SymbolSwatch } from './symbols'
import { SectionCard } from './section-card'

function Row({ swatch, label, hint }: { swatch: React.ReactNode; label: string; hint?: string }) {
  return (
    <li className="flex items-center gap-2.5 py-1">
      {swatch}
      <span className="min-w-0 text-[13px] leading-tight">
        {label}
        {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
      </span>
    </li>
  )
}

const Line = ({ stroke, width, dash }: { stroke: string; width: number; dash?: string }) => (
  <svg width="24" height="24" viewBox="-12 -12 24 24" className="shrink-0" aria-hidden>
    <line x1="-10" y1="0" x2="10" y2="0" stroke={stroke} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
  </svg>
)

export function Legend() {
  return (
    <SectionCard title="Legend">
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 @min-[480px]:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Cameras</p>
          <ul>
            <Row swatch={<SymbolSwatch><CameraSymbol status="online" number={1} /></SymbolSwatch>} label="Camera — online" />
            <Row swatch={<SymbolSwatch><CameraSymbol status="alert" number={2} /></SymbolSwatch>} label="Camera — alert" />
            <Row swatch={<SymbolSwatch><CameraSymbol status="offline" number={3} /></SymbolSwatch>} label="Camera — offline" hint="Crossed out" />
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Access points</p>
          <ul>
            <Row swatch={<SymbolSwatch><PortalSymbol kind="entrance" /></SymbolSwatch>} label="Entrance" />
            <Row swatch={<SymbolSwatch><PortalSymbol kind="exit" /></SymbolSwatch>} label="Exit" />
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Areas</p>
          <ul>
            <Row
              swatch={
                <SymbolSwatch>
                  <rect x="-10" y="-7" width="20" height="14" rx="3" fill="rgb(139 92 246 / 0.1)" stroke="var(--primary)" strokeOpacity="0.5" strokeDasharray="2 2" />
                </SymbolSwatch>
              }
              label="Zone"
            />
            <Row
              swatch={
                <SymbolSwatch>
                  <rect x="-10" y="-7" width="20" height="14" rx="3" fill="url(#em-restricted)" stroke="var(--destructive)" strokeOpacity="0.8" strokeDasharray="4 2" />
                  <g transform="translate(6 4)"><RestrictedBadge /></g>
                </SymbolSwatch>
              }
              label="Restricted zone"
              hint="Simulated access policy"
            />
            <Row
              swatch={<SymbolSwatch><g transform="scale(1.8)"><GapBadge /></g></SymbolSwatch>}
              label="No live camera"
              hint="Every camera in the zone is offline"
            />
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Coverage &amp; routes</p>
          <ul>
            <Row
              swatch={
                <SymbolSwatch>
                  <path d="M -8 0 L 8 -7 A 10.6 10.6 0 0 1 8 7 Z" fill="rgb(139 92 246 / 0.25)" stroke="rgb(139 92 246 / 0.7)" strokeWidth="0.9" />
                </SymbolSwatch>
              }
              label="Coverage area"
              hint="Illustrative field of view"
            />
            <Row
              swatch={
                <SymbolSwatch>
                  <path d="M -8 0 L 8 -7 A 10.6 10.6 0 0 1 8 7 Z" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.7" strokeDasharray="2 2" />
                </SymbolSwatch>
              }
              label="Offline coverage"
              hint="Dashed — not currently watched"
            />
            <Row swatch={<Line stroke="rgb(167 139 250 / 0.8)" width={2} />} label="Vehicle route" />
            <Row swatch={<Line stroke="rgb(125 211 252 / 0.9)" width={1.3} dash="3 2.5" />} label="Walkway" />
            <Row swatch={<Line stroke="rgb(251 191 36 / 0.9)" width={1.6} dash="1 3" />} label="Patrol route" />
          </ul>
        </div>
      </div>
    </SectionCard>
  )
}

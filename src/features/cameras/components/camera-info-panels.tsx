import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, CircleAlert, CircleCheck, Loader2, MapPin, Radio } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import { dashboardActions } from '@/features/dashboard/store'
import type { ActivityEvent, Camera } from '@/features/dashboard/types'
import { formatShortTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { getCameraHealth } from '../data/camera-health'
import { facingDirection, HEALTH_META, isConnected } from '../lib/presentation'

function Panel({ title, icon: Icon, children, aside }: { title: string; icon: typeof MapPin; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card" aria-label={title}>
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Icon className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">{title}</h2>
        {aside && <div className="ml-auto">{aside}</div>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

function Row({ label, value, mono, tone }: { label: string; value: React.ReactNode; mono?: boolean; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-xs">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('text-right text-foreground', mono && 'font-mono', tone)}>{value}</dd>
    </div>
  )
}

/* ------------------------------------------------------------------------ */

export function LocationPanel({ camera }: { camera: Camera }) {
  const navigate = useNavigate()
  return (
    <Panel title="Location" icon={MapPin}>
      <p className="text-sm font-medium">{camera.location}</p>
      <dl className="mt-2 divide-y divide-border">
        <Row label="Area" value={ZONE_LABELS[camera.zone]} />
        <Row label="Facing" value={facingDirection(camera.map.heading)} tone="capitalize" />
        <Row label="Map marker" value={`#${camera.number}`} mono />
      </dl>
      <Button
        variant="outline"
        size="sm"
        className="mt-3 w-full"
        onClick={() => {
          dashboardActions.selectCamera(camera.id)
          navigate('/')
        }}
      >
        <MapPin /> Show on Overview map
      </Button>
    </Panel>
  )
}

/* ------------------------------------------------------------------------ */

interface ConnectionPanelProps {
  camera: Camera
  now: number
  onEvent: (event: ActivityEvent) => void
}

type TestState = { phase: 'idle' } | { phase: 'testing' } | { phase: 'done'; ok: boolean; message: string; at: number }

export function ConnectionPanel({ camera, now, onEvent }: ConnectionPanelProps) {
  const health = getCameraHealth(camera.id)
  const connected = isConnected(camera)
  const [test, setTest] = useState<TestState>({ phase: 'idle' })
  const timer = useRef<number | undefined>(undefined)

  // The page remounts this panel per camera (key), so the test result resets on switch.
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const runTest = () => {
    setTest({ phase: 'testing' })
    timer.current = window.setTimeout(() => {
      const ok = connected
      const latency = health.latencyMs ? health.latencyMs + Math.round(Math.random() * 12 - 6) : 0
      const message = ok ? `Responded in ${latency} ms` : 'No response — device unreachable'
      const at = Date.now()
      setTest({ phase: 'done', ok, message, at })
      onEvent({
        id: `${camera.id}-test-${at}`,
        type: 'system',
        severity: ok ? 'info' : 'medium',
        title: ok ? 'Connection test passed' : 'Connection test failed',
        description: `${message} (simulated)`,
        cameraId: camera.id,
        timestamp: at,
      })
    }, 1200)
  }

  // Simulated heartbeat every 10 s for connected cameras
  const heartbeatSecondsAgo = Math.floor(now / 1000 + camera.number) % 10

  return (
    <Panel
      title="Connection"
      icon={Radio}
      aside={
        <Badge variant={connected ? 'success' : 'muted'}>
          <span className={cn('size-1.5 rounded-full', connected ? 'bg-success' : 'bg-muted-foreground')} />
          {connected ? 'Connected' : 'Disconnected'}
        </Badge>
      }
    >
      <dl className="divide-y divide-border">
        <Row label="Stream" value="RTSP · H.265 (simulated)" />
        <Row label="Resolution" value={camera.resolution} mono />
        <Row label="Frame rate" value={connected ? `${camera.fps} fps` : '—'} mono />
        <Row label="Bitrate" value={health.bitrateMbps !== null ? `${health.bitrateMbps} Mbps` : '—'} mono />
        <Row label="Latency" value={health.latencyMs !== null ? `${health.latencyMs} ms` : '—'} mono />
        <Row label="IP address" value={`${health.ipAddress} (demo)`} mono />
        <Row
          label="Last heartbeat"
          value={connected ? `${heartbeatSecondsAgo}s ago` : camera.lastSeen ? `${formatShortTime(camera.lastSeen)} · failing` : '—'}
          mono
          tone={connected ? undefined : 'text-destructive'}
        />
      </dl>
      <Button variant="outline" size="sm" className="mt-3 w-full" onClick={runTest} disabled={test.phase === 'testing'}>
        {test.phase === 'testing' ? <Loader2 className="animate-spin" /> : <Activity />}
        {test.phase === 'testing' ? 'Testing connection…' : 'Test connection'}
      </Button>
      {test.phase === 'done' && (
        <p
          role="status"
          className={cn('mt-2 flex items-center gap-1.5 text-xs', test.ok ? 'text-success' : 'text-destructive')}
        >
          {test.ok ? <CircleCheck className="size-3.5" /> : <CircleAlert className="size-3.5" />}
          {test.message} · {formatShortTime(test.at)} (simulated)
        </p>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------------ */

export function HealthPanel({ camera }: { camera: Camera }) {
  const health = getCameraHealth(camera.id)
  const meta = HEALTH_META[health.level]
  const radius = 26
  const circumference = 2 * Math.PI * radius

  return (
    <Panel title="Camera health" icon={Activity} aside={<Badge variant={meta.badge}>{meta.label}</Badge>}>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" role="img" aria-label={`Health score ${health.score} out of 100`}>
          <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--muted)" strokeWidth="6" />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={meta.stroke}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - health.score / 100)}
          />
          <text x="32" y="37" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--foreground)" transform="rotate(90 32 32)">
            {health.score}
          </text>
        </svg>
        <div className="min-w-0 text-xs">
          <p className={cn('font-medium', meta.text)}>Health score {health.score} / 100</p>
          <p className="mt-0.5 text-muted-foreground">{health.model}</p>
        </div>
      </div>

      <dl className="mt-3 divide-y divide-border">
        <Row label="Uptime (30 days)" value={`${health.uptime30d}%`} mono />
        <Row
          label="Packet loss"
          value={health.packetLossPercent !== null ? `${health.packetLossPercent}%` : '—'}
          mono
          tone={health.packetLossPercent !== null && health.packetLossPercent > 1 ? 'text-warning' : undefined}
        />
        <Row label="Device temperature" value={health.temperatureC !== null ? `${health.temperatureC} °C` : '—'} mono />
        <Row
          label="Recording"
          value={health.recording === 'recording' ? 'Recording' : 'Interrupted'}
          tone={health.recording === 'recording' ? undefined : 'text-destructive'}
        />
        <Row label="Firmware" value={health.firmware} mono />
        <Row label="Installed" value={health.installedOn} mono />
        <Row label="Last maintenance" value={health.lastMaintenance} mono />
      </dl>

      <div className="mt-3">
        <p className="mb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Issues</p>
        {health.issues.length === 0 ? (
          <p className="flex items-center gap-1.5 text-xs text-success">
            <CircleCheck className="size-3.5" /> No issues detected
          </p>
        ) : (
          <ul className="space-y-1.5">
            {health.issues.map((issue) => (
              <li key={issue} className={cn('flex items-start gap-1.5 text-xs', meta.text)}>
                <CircleAlert className="mt-px size-3.5 shrink-0" />
                {issue}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-[10.5px] text-muted-foreground">Simulated device telemetry.</p>
    </Panel>
  )
}

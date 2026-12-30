import { useMemo } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Popover as PopoverPrimitive } from 'radix-ui'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getCamera } from '@/features/dashboard/data/demo-data'
import { SEVERITY_META } from '@/features/dashboard/lib/presentation'
import { dashboardActions, selectOpenAlerts, useDashboard } from '@/features/dashboard/store'
import { useNow } from '@/hooks/use-now'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Bell menu listing unacknowledged (simulated) alerts. */
export function NotificationsMenu() {
  const events = useDashboard((s) => s.events)
  const alerts = useMemo(() => selectOpenAlerts(events), [events])
  const now = useNow(15_000)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const openCamera = (cameraId: string) =>
    pathname === '/' ? dashboardActions.selectCamera(cameraId) : navigate(`/cameras/${cameraId}`)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative text-muted-foreground hover:text-foreground"
          aria-label={`Notifications, ${alerts.length} unacknowledged`}
        >
          <Bell />
          {alerts.length > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9.5px] font-bold text-white tabular-nums">
              {alerts.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Alerts</p>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
            disabled={alerts.length === 0}
            onClick={() => dashboardActions.acknowledgeAll()}
          >
            <CheckCheck className="size-3.5" /> Acknowledge all
          </Button>
        </div>
        <ul className="max-h-80 overflow-y-auto">
          {alerts.length === 0 && (
            <li className="px-4 py-8 text-center text-xs text-muted-foreground">You're all caught up.</li>
          )}
          {alerts.map((alert) => {
            const camera = getCamera(alert.cameraId)
            return (
              <li key={alert.id} className="flex gap-3 border-b border-border px-4 py-3 last:border-0">
                <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', SEVERITY_META[alert.severity].dot)} />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    className="text-left text-[13px] font-medium hover:text-primary"
                    onClick={() => camera && openCamera(camera.id)}
                  >
                    {alert.title}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {camera?.name ?? 'System'} · {formatRelative(alert.timestamp, now)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-6 shrink-0 px-2 text-[11px]"
                  onClick={() => dashboardActions.acknowledge(alert.id)}
                >
                  Ack
                </Button>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center justify-between border-t border-border px-4 py-2">
          <p className="text-[10.5px] text-muted-foreground">Simulated alerts</p>
          <PopoverPrimitive.Close asChild>
            <Link to="/alerts" className="text-[11px] font-medium text-primary hover:underline">
              View all alerts
            </Link>
          </PopoverPrimitive.Close>
        </div>
      </PopoverContent>
    </Popover>
  )
}

import { useLocation } from 'react-router-dom'

import { CameraSearch } from '@/components/layout/topbar/camera-search'
import { LiveClock } from '@/components/layout/topbar/live-clock'
import { NotificationsMenu } from '@/components/layout/topbar/notifications-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { navigation } from '@/config/navigation'
import { FlaskConical } from 'lucide-react'

/** Resolve the current route's title from the navigation config. */
function usePageTitle() {
  const { pathname } = useLocation()
  const item = navigation
    .flatMap((s) => s.items)
    .filter((i) => (i.href === '/' ? pathname === '/' : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]
  return item?.title ?? ''
}

export function Topbar() {
  const title = usePageTitle()

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-background/80 px-5 backdrop-blur">
      <p className="text-sm font-semibold text-foreground">{title}</p>

      <div className="ml-2 hidden max-w-md flex-1 md:block">
        <CameraSearch />
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              className="mr-1 hidden items-center gap-1.5 rounded-md border border-warning/25 bg-warning/10 px-2 py-1 text-[11px] font-medium text-amber-300 lg:flex"
            >
              <FlaskConical className="size-3.5" />
              Demo data
            </span>
          </TooltipTrigger>
          <TooltipContent>All cameras, alerts and metrics are simulated</TooltipContent>
        </Tooltip>
        <LiveClock />
        <NotificationsMenu />
        <div
          className="ml-1 flex size-8 items-center justify-center rounded-full bg-primary-subtle text-xs font-semibold text-accent-foreground ring-1 ring-primary/30"
          title="Security admin (demo user)"
          aria-label="Signed in as Security admin (demo user)"
          role="img"
        >
          SA
        </div>
      </div>
    </header>
  )
}

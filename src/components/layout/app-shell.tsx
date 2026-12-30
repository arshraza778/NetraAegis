import { Outlet, useLocation } from 'react-router-dom'

import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { AssistantLauncher } from '@/features/assistant/assistant-launcher'
import { useMediaQuery } from '@/hooks/use-media-query'
import { usePersistentState } from '@/hooks/use-persistent-state'

/** Root layout: fixed sidebar + topbar, routed content scrolls independently. */
export function AppShell() {
  const [collapsed, setCollapsed] = usePersistentState('vi.sidebar.collapsed', false)
  const { pathname } = useLocation()
  // On narrow screens the sidebar always stays in its icon-only form
  const narrow = useMediaQuery('(max-width: 767px)')
  const onAssistantPage = pathname === '/assistant' || pathname.startsWith('/assistant/')

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar collapsed={collapsed || narrow} onToggle={narrow ? undefined : () => setCollapsed((c) => !c)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      {/* The full assistant page replaces the floating launcher */}
      {!onAssistantPage && <AssistantLauncher />}
    </div>
  )
}

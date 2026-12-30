import type { LucideIcon } from 'lucide-react'
import { Bot, Brain, FileBarChart, FileSearch, History, LayoutGrid, Map as MapIcon, ScanSearch, Siren, Video } from 'lucide-react'

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
}

export interface NavSection {
  label?: string
  items: NavItem[]
}

/**
 * Sidebar navigation. Add a section or item here when a new feature
 * route is registered in `src/app/router.tsx`.
 */
export const navigation: NavSection[] = [
  {
    items: [
      { title: 'Overview', href: '/', icon: LayoutGrid },
      { title: 'Live Cameras', href: '/cameras', icon: Video },
      { title: 'Environment Map', href: '/map', icon: MapIcon },
      { title: 'Person Search', href: '/search', icon: ScanSearch },
      { title: 'Alerts', href: '/alerts', icon: Siren },
      { title: 'Investigations', href: '/investigations', icon: FileSearch },
      { title: 'Event History', href: '/events', icon: History },
      { title: 'Reports', href: '/reports', icon: FileBarChart },
      { title: 'AI Memory', href: '/memory', icon: Brain },
      { title: 'AI Assistant', href: '/assistant', icon: Bot },
    ],
  },
]

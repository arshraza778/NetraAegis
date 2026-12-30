import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'

/**
 * Application routes. Feature pages are lazy-loaded children of the shell
 * (and listed in `src/config/navigation.ts`).
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('@/features/dashboard/overview-page')).OverviewPage,
        }),
      },
      {
        path: 'cameras',
        lazy: async () => ({
          Component: (await import('@/features/cameras/cameras-page')).CamerasPage,
        }),
      },
      {
        path: 'cameras/:cameraId',
        lazy: async () => ({
          Component: (await import('@/features/cameras/camera-detail-page')).CameraDetailPage,
        }),
      },
      {
        path: 'map',
        lazy: async () => ({
          Component: (await import('@/features/environment-map/environment-map-page')).EnvironmentMapPage,
        }),
      },
      {
        path: 'search',
        lazy: async () => ({
          Component: (await import('@/features/person-search/person-search-page')).PersonSearchPage,
        }),
      },
      {
        path: 'search/match/:matchId',
        lazy: async () => ({
          Component: (await import('@/features/person-search/match-detail-page')).MatchDetailPage,
        }),
      },
      {
        path: 'alerts',
        lazy: async () => ({
          Component: (await import('@/features/alerts/alerts-page')).AlertsPage,
        }),
      },
      {
        path: 'reports',
        lazy: async () => ({
          Component: (await import('@/features/reports/reports-page')).ReportsPage,
        }),
      },
      {
        path: 'memory',
        lazy: async () => ({
          Component: (await import('@/features/ai-memory/ai-memory-page')).AiMemoryPage,
        }),
      },
      {
        path: 'investigations',
        lazy: async () => ({
          Component: (await import('@/features/investigations/investigations-page')).InvestigationsPage,
        }),
      },
      {
        path: 'investigations/:investigationId',
        lazy: async () => ({
          Component: (await import('@/features/investigations/investigation-detail-page')).InvestigationDetailPage,
        }),
      },
      {
        path: 'events',
        lazy: async () => ({
          Component: (await import('@/features/event-history/event-history-page')).EventHistoryPage,
        }),
      },
      {
        path: 'assistant/:conversationId?',
        lazy: async () => ({
          Component: (await import('@/features/assistant/assistant-page')).AssistantPage,
        }),
      },
    ],
  },
])

import { FlaskConical } from 'lucide-react'

import { ActivityFeed } from './components/activity-feed'
import { AiIntelligencePanel } from './components/ai-intelligence-panel'
import { CameraGrid } from './components/camera-grid'
import { CameraViewerDialog } from './components/camera-viewer-dialog'
import { SocietyMap } from './components/society-map'
import { StatusCards } from './components/status-cards'
import { DEMO_SOCIETY } from './data/demo-data'
import { useSimulatedActivity } from './hooks/use-simulated-activity'

export function OverviewPage() {
  useSimulatedActivity()

  return (
    <div className="flex h-full">
      <div className="@container min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-5 @min-[1100px]:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">{DEMO_SOCIETY.name}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">Security overview · 12 cameras across 1 site</p>
            </div>
            <p className="flex items-center gap-1.5 rounded-md border border-warning/25 bg-warning/10 px-2.5 py-1 text-xs text-amber-300">
              <FlaskConical className="size-3.5" />
              Simulated demo data — no live cameras or AI connected
            </p>
          </div>

          <StatusCards />

          <div className="grid grid-cols-1 gap-5 @min-[1080px]:grid-cols-[minmax(0,1fr)_380px]">
            <CameraGrid />
            {/* Feed matches the camera grid's height when side by side */}
            <div className="relative min-h-[420px]">
              <ActivityFeed className="absolute inset-0" />
            </div>
          </div>

          <SocietyMap />
        </div>
      </div>

      <AiIntelligencePanel />
      <CameraViewerDialog />
    </div>
  )
}

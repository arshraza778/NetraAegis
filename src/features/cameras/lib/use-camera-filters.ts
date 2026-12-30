import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { ZONE_LABELS } from '@/features/dashboard/lib/presentation'
import type { Camera, CameraZone } from '@/features/dashboard/types'

import type { CameraFilters, ConnectionFilter, DirectoryView } from '../types'
import { isConnected } from './presentation'

const ZONES = Object.keys(ZONE_LABELS) as CameraZone[]
const CONNECTIONS: ConnectionFilter[] = ['all', 'online', 'offline']

/**
 * Directory filters kept in the URL (?q=&zone=&status=&view=) so they survive
 * opening a camera and returning to the grid, and can be shared as a link.
 */
export function useCameraFilters() {
  const [params, setParams] = useSearchParams()

  const filters: CameraFilters = useMemo(() => {
    const zone = params.get('zone') as CameraZone | null
    const status = params.get('status') as ConnectionFilter | null
    return {
      query: params.get('q') ?? '',
      zone: zone && ZONES.includes(zone) ? zone : 'all',
      connection: status && CONNECTIONS.includes(status) ? status : 'all',
    }
  }, [params])

  const view: DirectoryView = params.get('view') === 'list' ? 'list' : 'grid'

  const update = useCallback(
    (patch: Partial<CameraFilters> & { view?: DirectoryView }) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          const set = (key: string, value: string | undefined, fallback: string) => {
            if (value === undefined) return
            if (value === fallback) next.delete(key)
            else next.set(key, value)
          }
          set('q', patch.query, '')
          set('zone', patch.zone, 'all')
          set('status', patch.connection, 'all')
          set('view', patch.view, 'grid')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const clear = useCallback(() => update({ query: '', zone: 'all', connection: 'all' }), [update])

  const active = filters.query !== '' || filters.zone !== 'all' || filters.connection !== 'all'

  return { filters, view, update, clear, active }
}

export function matchesQuery(camera: Camera, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [camera.id, camera.name, camera.location, ZONE_LABELS[camera.zone], `cam ${camera.number}`].some((v) =>
    v.toLowerCase().includes(q),
  )
}

export function matchesConnection(camera: Camera, connection: ConnectionFilter) {
  if (connection === 'all') return true
  return connection === 'online' ? isConnected(camera) : !isConnected(camera)
}

export function filterCameras(cameras: Camera[], { query, zone, connection }: CameraFilters) {
  return cameras.filter(
    (c) => matchesQuery(c, query) && (zone === 'all' || c.zone === zone) && matchesConnection(c, connection),
  )
}

import type { LayerKey, MapFilters } from '../types'

export const DEFAULT_FILTERS: MapFilters = {
  layers: { cameras: true, zones: true, restricted: true, coverage: true, connections: true, portals: true },
  statuses: { online: true, alert: true, offline: true },
}

export const LAYER_LABELS: Record<LayerKey, string> = {
  cameras: 'Cameras',
  zones: 'Zones',
  restricted: 'Restricted zones',
  coverage: 'Coverage areas',
  connections: 'Connections',
  portals: 'Entrances & exits',
}

/** Merges stored filters over the defaults so older or partial saved values stay valid. */
export function normaliseFilters(value: unknown): MapFilters {
  const stored = (value && typeof value === 'object' ? value : {}) as Partial<MapFilters>
  const pick = <T extends string>(defaults: Record<T, boolean>, source?: Partial<Record<T, unknown>>) =>
    Object.fromEntries(
      (Object.keys(defaults) as T[]).map((key) => [key, typeof source?.[key] === 'boolean' ? source[key] : defaults[key]]),
    ) as Record<T, boolean>
  return {
    layers: pick(DEFAULT_FILTERS.layers, stored.layers),
    statuses: pick(DEFAULT_FILTERS.statuses, stored.statuses),
  }
}

export const filtersAreDefault = (filters: MapFilters) =>
  Object.values(filters.layers).every(Boolean) && Object.values(filters.statuses).every(Boolean)

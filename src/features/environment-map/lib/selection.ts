import type { Selection } from '../types'

/** Selection is kept in the URL (`?sel=camera:CAM-06`) so Back from a camera page restores it. */
export const serialiseSelection = (s: Selection) => `${s.kind}:${s.id}`

export function parseSelection(value: string | null): Selection | null {
  if (!value) return null
  const index = value.indexOf(':')
  if (index < 0) return null
  const kind = value.slice(0, index)
  const id = value.slice(index + 1)
  if (!id || (kind !== 'camera' && kind !== 'area' && kind !== 'portal')) return null
  return { kind, id }
}

export const isSameSelection = (a: Selection | null, b: Selection | null) => !!a && !!b && a.kind === b.kind && a.id === b.id

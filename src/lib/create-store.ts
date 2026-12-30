import { useSyncExternalStore } from 'react'

/**
 * Minimal external store (no dependency) for state shared between parts of
 * the UI that are far apart in the tree, e.g. the topbar and a feature page.
 *
 * Selectors passed to `useStore` must return values that are stable between
 * calls (state fields or primitives). Derive arrays/objects with useMemo.
 */
export interface Store<T> {
  getState: () => T
  setState: (update: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

export function createStore<T extends object>(initialState: T): Store<T> {
  let state = initialState
  const listeners = new Set<() => void>()

  return {
    getState: () => state,
    setState: (update) => {
      const patch = typeof update === 'function' ? update(state) : update
      state = { ...state, ...patch }
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export function useStore<T extends object, S>(store: Store<T>, selector: (state: T) => S): S {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()))
}

import { useEffect, useState } from 'react'

/**
 * useState that is mirrored to localStorage. Storage can be unavailable
 * (private mode, blocked site data), so every access is guarded and the
 * hook falls back to in-memory state.
 */
export function usePersistentState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      return stored !== null ? (JSON.parse(stored) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable — keep in-memory value */
    }
  }, [key, value])

  return [value, setValue] as const
}

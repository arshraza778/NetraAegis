import { useCallback, useEffect, useState, type RefObject } from 'react'

/**
 * Fullscreen for one element. Uses the browser Fullscreen API when it is
 * available; otherwise (e.g. inside a sandboxed iframe) falls back to an
 * in-page "expanded" mode that the caller renders as a fixed overlay.
 */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [native, setNative] = useState(false)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const onChange = () => setNative(document.fullscreenElement === ref.current && ref.current !== null)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [ref])

  // Esc leaves the fallback mode (native mode handles Esc itself)
  useEffect(() => {
    if (!fallback) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFallback(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fallback])

  // Leave fullscreen if the element unmounts
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    },
    [],
  )

  const enter = useCallback(async () => {
    const el = ref.current
    if (el && document.fullscreenEnabled && el.requestFullscreen) {
      try {
        await el.requestFullscreen()
        return
      } catch {
        /* fall through to the in-page fallback */
      }
    }
    setFallback(true)
  }, [ref])

  const exit = useCallback(async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    setFallback(false)
  }, [])

  const isFullscreen = native || fallback

  const toggle = useCallback(() => (isFullscreen ? exit() : enter()), [isFullscreen, enter, exit])

  return { isFullscreen, isFallback: fallback, enter, exit, toggle }
}

import { useCallback, useEffect, useState } from 'react'

// Dos razones para quedarse quieto:
// - el sistema pide movimiento reducido (prefers-reduced-motion);
// - el usuario tocó "Pausar movimiento" (se guarda en este navegador).
// Pausar nunca frena la petición: solo la escena.

const KEY = 'liner:motion-paused'
const QUERY = '(prefers-reduced-motion: reduce)'

function readPaused(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function useMotionPref() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(QUERY).matches,
  )
  const [paused, setPaused] = useState(readPaused)

  useEffect(() => {
    const media = window.matchMedia(QUERY)
    const onChange = () => setReduced(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const togglePaused = useCallback(() => {
    setPaused((p) => {
      const next = !p
      try {
        localStorage.setItem(KEY, next ? '1' : '0')
      } catch {
        // Sin localStorage la preferencia dura hasta recargar.
      }
      return next
    })
  }, [])

  return { reduced, paused, still: reduced || paused, togglePaused }
}

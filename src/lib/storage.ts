import type { DailyPick } from '../types'

// Guardamos en el navegador (localStorage) dos cosas, por usuario de Spotify:
//   - el Descubrimiento del día de HOY, para no volver a generarlo (ni pagarlo)
//     si se recarga la página o se reinicia el server;
//   - el historial de "ya propuestos", que se manda al backend para que no
//     repita discos aunque haya perdido su memoria.
// Es por dispositivo: el celular y la compu tienen cada uno el suyo.
// localStorage puede fallar (modo privado, cuota llena): en ese caso seguimos
// sin guardar nada, como si no existiera.

const MAX_HISTORY = 40
const dailyPrefix = (userId: string) => `liner:daily:${userId}:`
const historyKey = (userId: string) => `liner:history:${userId}`

export function loadDaily(userId: string, date: string): DailyPick | null {
  try {
    const raw = localStorage.getItem(dailyPrefix(userId) + date)
    if (!raw) return null
    const pick = JSON.parse(raw) as DailyPick
    // Descartamos lo guardado con un formato viejo (sin tapa ni link).
    return pick.album && pick.coverUrl && pick.spotifyUrl ? pick : null
  } catch {
    return null
  }
}

export function saveDaily(userId: string, date: string, pick: DailyPick) {
  try {
    // Borramos los de otros días: solo nos interesa el de hoy.
    const prefix = dailyPrefix(userId)
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(prefix)) localStorage.removeItem(key)
    }
    localStorage.setItem(prefix + date, JSON.stringify(pick))
  } catch {
    // Sin localStorage: no pasa nada, el backend igual tiene su cache.
  }
}

export function loadHistory(userId: string): string[] {
  try {
    const raw = localStorage.getItem(historyKey(userId))
    const history: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(history)
      ? history.filter((e): e is string => typeof e === 'string')
      : []
  } catch {
    return []
  }
}

export function addToHistory(userId: string, entries: unknown) {
  if (!Array.isArray(entries) || entries.length === 0) return
  try {
    const merged = new Set([
      ...loadHistory(userId),
      ...entries.filter((e): e is string => typeof e === 'string'),
    ])
    localStorage.setItem(
      historyKey(userId),
      JSON.stringify([...merged].slice(-MAX_HISTORY)),
    )
  } catch {
    // Sin localStorage: el backend igual recuerda mientras siga vivo.
  }
}

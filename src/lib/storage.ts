import type { DailyPick } from '../types'
import { SPOTIFY_STORAGE_KEYS } from './spotifyToken.ts'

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

// Al cerrar sesión en Liner borramos todo lo personal que quedó en este
// navegador: el disco del día y el historial de cada usuario, y la conexión
// con Spotify (token, refresh_token, el code_verifier y el state de un
// login a medio terminar y la cuenta de Liner dueña de la conexión). Sin esto, en un
// navegador compartido el siguiente veía el disco del anterior. Las
// preferencias del dispositivo (como pausar el movimiento,
// liner:motion-paused) se quedan: no son de nadie en particular.
const PERSONAL_PREFIXES = ['liner:daily:', 'liner:history:']

// storage se puede pasar para los tests; si no, es el localStorage real.
export function clearPersonalData(storage?: Storage) {
  try {
    storage ??= localStorage
    for (const key of Object.values(SPOTIFY_STORAGE_KEYS)) {
      storage.removeItem(key)
    }
    // Copiamos las claves antes de borrar: borrar mientras se recorre puede
    // saltear alguna.
    for (const key of Object.keys(storage)) {
      if (PERSONAL_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        storage.removeItem(key)
      }
    }
  } catch {
    // Sin localStorage no hay nada guardado que borrar.
  }
}

// De quién es la conexión de Spotify guardada en este navegador (SEC-05).
//
// El token y el refresh_token de Spotify viven en localStorage, por
// navegador y no por cuenta de Liner. Antes solo se borraban al tocar
// "Cerrar sesión": si la sesión de Liner terminaba sola (venció, se cerró
// en otra pestaña) o entraba otra cuenta, la siguiente persona heredaba el
// Spotify de la anterior. Ahora guardamos el id de Liner dueño de la
// conexión y, si no coincide con quien está adentro, se borra todo.
//
// Lógica pura (sin import.meta.env): se prueba con node --test.
import { SPOTIFY_STORAGE_KEYS } from './spotifyToken.ts'

// Con alguien adentro de Liner, qué hacer con la conexión guardada:
// - 'keep': es de quien está adentro;
// - 'claim': nadie anotado: se anota quien está adentro como dueño;
// - 'clear': es de otra cuenta de Liner: se borra lo personal (y después se
//   anota al nuevo dueño).
export type OwnerDecision = 'keep' | 'claim' | 'clear'

// storedOwner: el id de Liner anotado (null si no hay).
// currentUserId: el id de la sesión de Liner que está adentro.
export function decideSpotifyOwner(
  storedOwner: string | null,
  currentUserId: string,
): OwnerDecision {
  if (storedOwner === currentUserId) return 'keep'
  // Otra cuenta de Liner: lo guardado es del anterior.
  if (storedOwner) return 'clear'
  // Nadie anotado: es una conexión de antes de este cambio, o no hay
  // ninguna. Se la queda quien está adentro.
  return 'claim'
}

// ¿Este evento de Supabase Auth termina la sesión? SIGNED_OUT llega al
// tocar "Cerrar sesión", cuando el refresh de Supabase ya no sirve y cuando
// se cierra la sesión en otra pestaña. No miramos "sesión null" a secas: al
// abrir la app sin red, getSession puede dar null sin que la sesión haya
// terminado, y borraríamos el Spotify de alguien que sigue adentro.
export function endsLinerSession(event: string): boolean {
  return event === 'SIGNED_OUT'
}

const OWNER_KEY = SPOTIFY_STORAGE_KEYS.owner

// Lee el dueño anotado. Sin localStorage (modo privado), null.
export function readSpotifyOwner(storage?: Storage): string | null {
  try {
    return (storage ?? localStorage).getItem(OWNER_KEY)
  } catch {
    return null
  }
}

export function writeSpotifyOwner(userId: string, storage?: Storage): void {
  try {
    const target = storage ?? localStorage
    target.setItem(OWNER_KEY, userId)
  } catch {
    // Sin localStorage tampoco hay token guardado que cuidar.
  }
}

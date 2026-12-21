import { useCallback, useEffect, useRef, useState } from 'react'
import {
  SpotifyAuthError,
  authErrorKind,
  classifyRedirectError,
  clearToken,
  fetchProfile,
  getValidToken,
  handleRedirectCallback,
  hasStoredConnection,
  type SpotifyAuthErrorKind,
} from '../lib/spotify'
import type { SpotifyUser } from '../types'

// Hook que maneja todo el estado de autenticación:
// - detecta si volvemos del login de Spotify (?code=...)
// - guarda el token y trae el perfil
// - expone { user, loading, authError, logout } para que la UI decida qué
//   mostrar. authError dice POR QUÉ no se pudo conectar (o null si no hubo
//   problema), así la pantalla de conectar puede explicarlo en vez de
//   volver en silencio.
export function useSpotifyAuth() {
  const [user, setUser] = useState<SpotifyUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<SpotifyAuthErrorKind | null>(null)

  // Guard contra el doble-render de <StrictMode> en desarrollo: sin esto,
  // el efecto corre dos veces e intenta canjear el mismo code dos veces
  // (Spotify lo rechaza la segunda vez porque el code es de un solo uso).
  const didInit = useRef(false)
  // Sube cada vez que se desconecta. Si init() todavía estaba trayendo el
  // perfil con el token de antes (por ejemplo, el de otra cuenta de Liner
  // que se acaba de borrar), su resultado se descarta.
  const generation = useRef(0)

  useEffect(() => {
    if (didInit.current) return
    didInit.current = true

    async function init() {
      const started = generation.current
      const stale = () => generation.current !== started
      try {
        const params = new URLSearchParams(window.location.search)
        const code = params.get('code')
        const error = params.get('error')

        // Limpiamos la URL (?code / ?state / ?error) apenas la leemos.
        if (code || error) {
          window.history.replaceState({}, '', '/')
        }

        if (error) {
          throw new SpotifyAuthError(
            classifyRedirectError(error),
            `Spotify devolvió: ${error}`,
          )
        }
        if (code) await handleRedirectCallback(code, params.get('state'))

        // getValidToken renueva solo si el token de 1 h ya venció: así,
        // volver a Liner al otro día no te manda a conectar Spotify de nuevo.
        const hadConnection = hasStoredConnection()
        const token = await getValidToken()
        if (token) {
          const profile = await fetchProfile(token)
          if (stale()) return
          setUser(profile)
        } else if (hadConnection) {
          // Había una conexión pero el refresh_token ya no sirve.
          throw new SpotifyAuthError('expired', 'No se pudo renovar el token')
        }
      } catch (err) {
        console.error('Error de autenticación:', err)
        // Ya se desconectó mientras tanto: el error es de la conexión vieja.
        if (stale()) return
        // Solo borramos el token si el problema es de la conexión. Si fue
        // algo pasajero (sin internet, Spotify caído al renovar), lo dejamos
        // para que al recargar se pueda renovar sin reconectar.
        if (err instanceof SpotifyAuthError) clearToken()
        setAuthError(authErrorKind(err))
      } finally {
        setLoading(false)
      }
    }

    init()
  }, [])

  // Estable (useCallback): App la usa dentro de efectos.
  const logout = useCallback(() => {
    generation.current += 1
    clearToken()
    setUser(null)
    setAuthError(null)
  }, [])

  return { user, loading, authError, logout }
}

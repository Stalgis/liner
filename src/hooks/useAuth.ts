import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { endsLinerSession } from '../lib/spotifyOwner'

// Sesión de la cuenta de Liner (Supabase Auth). Ver ADR 0001: el login es de
// Liner, y Spotify es solo una conexión opcional que va después.
//
// Supabase guarda la sesión en localStorage y la renueva solo. Cuando el
// usuario vuelve del magic link, la URL trae los tokens en el #fragmento y
// supabase-js los lee por su cuenta (detectSessionInUrl): acá solo escuchamos.
//
// onSignedOut corre cada vez que la sesión de Liner termina (SIGNED_OUT): al
// tocar "Cerrar sesión", pero también si vence sola o se cierra en otra
// pestaña. App lo usa para borrar el Spotify y lo personal del navegador.
export function useAuth(onSignedOut?: () => void) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  // En un ref para que el efecto (que corre una sola vez) llame siempre a la
  // versión más nueva del callback.
  const onSignedOutRef = useRef(onSignedOut)
  useEffect(() => {
    onSignedOutRef.current = onSignedOut
  })

  useEffect(() => {
    // 1. La sesión que ya estaba guardada (o la que llega en la URL).
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    // 2. Cualquier cambio posterior: login, logout, renovación del token.
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (endsLinerSession(event)) onSignedOutRef.current?.()
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Manda el magic link. Al tocarlo, el usuario vuelve a esta misma página.
  // Si la cuenta no existe, Supabase la crea: registrarse y entrar es lo mismo.
  async function sendMagicLink(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return { session, loading, sendMagicLink, signOut }
}

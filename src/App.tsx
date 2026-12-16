import { useState } from 'react'
import Landing from './screen/Landing'
import Login from './screen/Login'
import { AccountMenu, DailyDiscovery, ConnectSpotify, Logo } from './components'
import { useAuth, useSpotifyAuth } from './hooks'

function App() {
  // Dos sesiones distintas (ver ADR 0001):
  // - la cuenta de Liner (Supabase), que es la que manda;
  // - la conexión con Spotify, opcional, que va adentro de la cuenta.
  const auth = useAuth()
  const spotify = useSpotifyAuth()
  const [wantsLogin, setWantsLogin] = useState(false)

  // 1. Mientras resolvemos las sesiones.
  if (auth.loading || spotify.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-subdued">Cargando…</p>
      </div>
    )
  }

  // 2. Sin cuenta de Liner → landing, o la pantalla de login si tocó "Entrar".
  if (!auth.session) {
    return wantsLogin ? (
      <Login
        onSendMagicLink={auth.sendMagicLink}
        onBack={() => setWantsLogin(false)}
      />
    ) : (
      <Landing onEnter={() => setWantsLogin(true)} />
    )
  }

  // Cerrar sesión de Liner también desconecta Spotify en este navegador.
  async function signOut() {
    spotify.logout()
    await auth.signOut()
    setWantsLogin(false)
  }

  // 3. Con cuenta → la app. Sin Spotify conectado, primero hay que conectarlo.
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
          <Logo size={20} />
          <AccountMenu
            email={auth.session.user.email ?? ''}
            spotifyUser={spotify.user}
            onDisconnectSpotify={spotify.logout}
            onSignOut={signOut}
          />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-10 lg:px-8 lg:pt-12">
        {spotify.user ? (
          <DailyDiscovery userId={spotify.user.id} />
        ) : (
          <ConnectSpotify />
        )}
      </main>
    </div>
  )
}

export default App

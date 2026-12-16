import { useState } from 'react'
import { LogOut } from 'lucide-react'
import Landing from './screen/Landing'
import Login from './screen/Login'
import { Profile, DailyDiscovery, ConnectSpotify } from './components'
import { useAuth, useSpotifyAuth } from './hooks'
import { Button } from '@/components/ui/button'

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
      <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
        <span className="text-lg font-bold">Liner</span>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-subdued sm:inline">
            {auth.session.user.email}
          </span>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut />
            Cerrar sesión
          </Button>
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col items-center gap-8 p-8">
        {spotify.user ? (
          <>
            <Profile user={spotify.user} onDisconnect={spotify.logout} />
            <DailyDiscovery userId={auth.session.user.id} />
          </>
        ) : (
          <ConnectSpotify />
        )}
      </main>
    </div>
  )
}

export default App

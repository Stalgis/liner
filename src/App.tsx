import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Landing from './screen/Landing'
import Login from './screen/Login'
import Gustos from './screen/Gustos'
import { AccountMenu, DailyDiscovery, ConnectSpotify, Logo } from './components'
import { useAuth, useGustos, useSpotifyAuth } from './hooks'
import { MIN_GUSTOS } from './lib/gustos'

function App() {
  // Dos sesiones distintas (ver ADR 0001):
  // - la cuenta de Liner (Supabase), que es la que manda;
  // - la conexión con Spotify, opcional, que va adentro de la cuenta.
  const auth = useAuth()
  const spotify = useSpotifyAuth()
  const [wantsLogin, setWantsLogin] = useState(false)

  // 1. Mientras resolvemos las sesiones.
  if (auth.loading || spotify.loading) return <Loading />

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

  // 3. Con cuenta → la app (en su propio componente, porque sus hooks
  //    necesitan el usuario).
  return <Home session={auth.session} spotify={spotify} onSignOut={signOut} />
}

interface HomeProps {
  session: Session
  spotify: ReturnType<typeof useSpotifyAuth>
  onSignOut: () => void
}

function Home({ session, spotify, onSignOut }: HomeProps) {
  const gustos = useGustos(session.user.id)
  const [editingGustos, setEditingGustos] = useState(false)

  if (gustos.loading) return <Loading />

  // Sin al menos 3 Gustos no hay de dónde partir: primero se eligen.
  const needsGustos = gustos.gustos.length < MIN_GUSTOS

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
          <Logo size={20} />
          <AccountMenu
            email={session.user.email ?? ''}
            spotifyUser={spotify.user}
            onEditGustos={
              needsGustos || editingGustos ? undefined : () => setEditingGustos(true)
            }
            onDisconnectSpotify={spotify.logout}
            onSignOut={onSignOut}
          />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-10 lg:px-8 lg:pt-12">
        {needsGustos || editingGustos ? (
          <Gustos state={gustos} onDone={() => setEditingGustos(false)} />
        ) : spotify.user ? (
          // Por ahora el Descubrimiento del día sale del Spotify conectado;
          // que salga de los Gustos es el paso siguiente de #7.
          <DailyDiscovery userId={session.user.id} />
        ) : (
          <ConnectSpotify />
        )}
      </main>
    </div>
  )
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-subdued">Cargando…</p>
    </div>
  )
}

export default App

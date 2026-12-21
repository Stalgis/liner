import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Landing from './screen/Landing'
import Login from './screen/Login'
import Gustos from './screen/Gustos'
import Discoteca from './screen/Discoteca'
import { AccountMenu, DailyDiscovery, ConnectSpotify, Logo } from './components'
import { Counter } from './scene/Counter'
import { DevScene } from './scene/DevScene'
import { devSceneCase } from './scene/devScenario'
import { useAuth, useGustos, useSpotifyAuth } from './hooks'
import { MIN_GUSTOS } from './lib/gustos'
import { DISCOTECA_PATH, isDiscotecaPath } from './lib/discoteca'

function App() {
  // Dos sesiones distintas (ver ADR 0001):
  // - la cuenta de Liner (Supabase), que es la que manda;
  // - la conexión con Spotify, opcional, que va adentro de la cuenta.
  const auth = useAuth()
  const spotify = useSpotifyAuth()
  const [wantsLogin, setWantsLogin] = useState(false)

  // Datos de prueba aislados (solo en desarrollo): ?escena=lenta, etc.
  const devCase = import.meta.env.DEV ? devSceneCase() : null
  if (devCase) return <DevScene scenario={devCase} />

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
  // ¿Estamos en la Discoteca? Sin router: se lee de la URL (/discoteca) y se
  // cambia con history.pushState, así funcionan el link directo y "Atrás".
  const [inDiscoteca, setInDiscoteca] = useState(() =>
    isDiscotecaPath(window.location.pathname),
  )

  // El botón "Atrás" (o "Adelante") del navegador cambia la URL sin
  // recargar: escuchamos ese evento para mostrar la pantalla que toca.
  useEffect(() => {
    const onPopState = () => setInDiscoteca(isDiscotecaPath(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Ir a la Discoteca (true) o volver al disco del día (false).
  function goToDiscoteca(value: boolean) {
    const path = value ? DISCOTECA_PATH : '/'
    if (window.location.pathname !== path) window.history.pushState(null, '', path)
    setInDiscoteca(value)
    window.scrollTo(0, 0)
  }

  if (gustos.loading) return <Loading />

  // Sin al menos 3 Gustos no hay de dónde partir: primero se eligen.
  const needsGustos = gustos.gustos.length < MIN_GUSTOS

  return (
    <Counter focus="center">
      <header>
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Logo size={20} />
          <div className="flex items-center gap-4">
            {/* Link sobrio a la Discoteca (o de vuelta al disco del día) */}
            {!needsGustos && !editingGustos && (
              <a
                href={inDiscoteca ? '/' : DISCOTECA_PATH}
                onClick={(e) => {
                  // Sin recargar la página: cambiamos la URL y el estado.
                  e.preventDefault()
                  goToDiscoteca(!inDiscoteca)
                }}
                className="inline-flex min-h-11 items-center rounded-md px-1 text-[15px] text-subdued transition-colors duration-150 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {inDiscoteca ? 'Disco del día' : 'Tu Discoteca'}
              </a>
            )}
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
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 pb-20 pt-8 sm:px-8 lg:pt-10">
        {needsGustos || editingGustos ? (
          <Gustos state={gustos} onDone={() => setEditingGustos(false)} />
        ) : inDiscoteca ? (
          // La Discoteca no depende de Spotify: lee lo guardado en Supabase.
          <Discoteca userId={session.user.id} onBack={() => goToDiscoteca(false)} />
        ) : spotify.user ? (
          // Por ahora el Descubrimiento del día sale del Spotify conectado;
          // que salga de los Gustos es el paso siguiente de #7.
          <DailyDiscovery key={session.user.id} userId={session.user.id} />
        ) : (
          <ConnectSpotify authError={spotify.authError} />
        )}
      </main>
    </Counter>
  )
}

// Mientras se verifica la sesión: discreto, sin batea (esa es para el disco).
function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-sombra">
      <Logo size={20} />
      <p role="status" className="text-[15px] text-muted">
        Cargando…
      </p>
    </div>
  )
}

export default App

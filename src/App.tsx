import { lazy, Suspense, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Landing from './screen/Landing'
// Directo de cada archivo y no del barril './components': el barril
// re-exporta DailyDiscovery de forma estática y metería su chunk en el
// principal.
import { AccountMenu } from './components/AccountMenu'
import { Logo } from './components/Logo'
import { Counter } from './scene/Counter'
import { devSceneCase } from './scene/devScenario'
import { useAuth, useGustos, useSpotifyAuth } from './hooks'
import { MIN_GUSTOS } from './lib/gustos'
import { clearPersonalData } from './lib/storage'
import {
  decideSpotifyOwner,
  readSpotifyOwner,
  writeSpotifyOwner,
} from './lib/spotifyOwner'
import { DISCOTECA_PATH, isDiscotecaPath } from './lib/discoteca'

// La escena de prueba (?escena=lenta, etc.) es solo de desarrollo. Con
// import() dinámico detrás de import.meta.env.DEV, en producción la rama es
// `null` y Vite ni siquiera genera el chunk: no depende de que el minificador
// adivine que el import estático quedó sin usar.
// Cada pantalla se baja cuando hace falta. La Landing queda en el chunk
// principal porque es lo primero que ve alguien sin cuenta; el resto
// (login, Gustos, el Descubrimiento con su escena) viene después.
const Login = lazy(() => import('./screen/Login'))
const Gustos = lazy(() => import('./screen/Gustos'))
const DailyDiscovery = lazy(() => import('./components/DailyDiscovery'))
const ConnectSpotify = lazy(() => import('./components/ConnectSpotify'))
const Discoteca = lazy(() => import('./screen/Discoteca'))

const DevScene = import.meta.env.DEV
  ? lazy(() => import('./scene/DevScene').then((m) => ({ default: m.DevScene })))
  : null

function App() {
  // Dos sesiones distintas (ver ADR 0001):
  // - la cuenta de Liner (Supabase), que es la que manda;
  // - la conexión con Spotify, opcional, que va adentro de la cuenta.
  const spotify = useSpotifyAuth()
  const { logout: disconnectSpotify } = spotify
  // Si la sesión de Liner termina sola (vence, se cierra en otra pestaña),
  // se borra lo mismo que con "Cerrar sesión": el siguiente que use este
  // navegador no hereda el Spotify ni el disco del anterior.
  const auth = useAuth(() => {
    disconnectSpotify()
    clearPersonalData()
  })
  const [wantsLogin, setWantsLogin] = useState(false)

  // La conexión de Spotify guardada es de UNA cuenta de Liner. Si entra otra
  // (sin pasar por "Cerrar sesión"), se borra la del anterior.
  const userId = auth.session?.user.id ?? null
  useEffect(() => {
    if (!userId) return
    const decision = decideSpotifyOwner(readSpotifyOwner(), userId)
    if (decision === 'keep') return
    if (decision === 'clear') {
      disconnectSpotify()
      clearPersonalData()
    }
    writeSpotifyOwner(userId)
  }, [userId, disconnectSpotify])

  // Datos de prueba aislados (solo en desarrollo): ?escena=lenta, etc.
  const devCase = import.meta.env.DEV ? devSceneCase() : null
  if (devCase && DevScene) {
    return (
      <Suspense fallback={<Loading />}>
        <DevScene scenario={devCase} />
      </Suspense>
    )
  }

  // 1. Mientras resolvemos la sesión de Liner. La de Spotify (fetch a /me)
  //    no bloquea: Landing, Login y Gustos no la usan. Solo la espera Home,
  //    en el lugar donde decide entre el Descubrimiento y "Conectá Spotify".
  if (auth.loading) return <Loading />

  // 2. Sin cuenta de Liner → landing, o la pantalla de login si tocó "Entrar".
  if (!auth.session) {
    return wantsLogin ? (
      <Suspense fallback={<Loading />}>
        <Login
          onSendMagicLink={auth.sendMagicLink}
          onBack={() => setWantsLogin(false)}
        />
      </Suspense>
    ) : (
      <Landing onEnter={() => setWantsLogin(true)} />
    )
  }

  // Cerrar sesión de Liner también desconecta Spotify en este navegador y
  // borra lo personal que quedó guardado (disco del día, historial, tokens):
  // si el navegador es compartido, el siguiente no ve nada del anterior.
  async function signOut() {
    spotify.logout()
    clearPersonalData()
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
        <Suspense fallback={<Pending />}>
          {needsGustos || editingGustos ? (
            <Gustos state={gustos} onDone={() => setEditingGustos(false)} />
          ) : inDiscoteca ? (
            // La Discoteca no depende de Spotify: lee lo guardado en Supabase.
            <Discoteca userId={session.user.id} onBack={() => goToDiscoteca(false)} />
          ) : spotify.loading ? (
            // Todavía no sabemos si hay Spotify conectado: ni el disco ni el
            // pedido de conectar, para no mostrar uno y saltar al otro.
            <Pending />
          ) : spotify.user ? (
            // Por ahora el Descubrimiento del día sale del Spotify conectado;
            // que salga de los Gustos es el paso siguiente de #7.
            <DailyDiscovery key={session.user.id} userId={session.user.id} />
          ) : (
            <ConnectSpotify authError={spotify.authError} />
          )}
        </Suspense>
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

// Mientras baja el chunk de una pantalla dentro del mostrador: el mismo
// "Cargando…" discreto, sin repetir el logo que ya está en el header.
function Pending() {
  return (
    <p role="status" className="text-[15px] text-muted">
      Cargando…
    </p>
  )
}

export default App

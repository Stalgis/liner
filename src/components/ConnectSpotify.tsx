import { login, type SpotifyAuthErrorKind } from '../lib'
import { Button } from '@/components/ui/button'

// Qué le decimos al usuario según por qué no se pudo conectar. Sin esto,
// cualquier falla lo devolvía a esta pantalla sin explicación.
const AVISOS: Record<SpotifyAuthErrorKind, string> = {
  'not-allowlisted':
    'Tu cuenta de Spotify todavía no está habilitada en la beta de Liner. Pedile acceso a Tomás.',
  'missing-verifier':
    'Volviste a Liner en otro navegador. Abrí Liner en tu navegador y probá de nuevo.',
  denied:
    'Cancelaste la conexión con Spotify. Cuando quieras, probá de nuevo.',
  expired:
    'Tu conexión con Spotify venció. Conectala de nuevo para seguir.',
  'token-exchange':
    'No pudimos terminar de conectar tu Spotify. Probá de nuevo en un rato.',
  unknown:
    'Algo salió mal al conectar tu Spotify. Probá de nuevo en un rato.',
}

interface ConnectSpotifyProps {
  // Por qué falló el último intento de conectar (null si no hubo intento
  // fallido). Lo calcula useSpotifyAuth.
  authError?: SpotifyAuthErrorKind | null
}

// Se muestra cuando el usuario ya entró a Liner pero todavía no conectó
// Spotify. Por ahora el Descubrimiento del día sale de su top de Spotify;
// cuando existan los Gustos elegidos a mano, conectar Spotify pasa a ser
// opcional (ver ADR 0001).
function ConnectSpotify({ authError = null }: ConnectSpotifyProps) {
  return (
    // Impreso en una hoja sobre el mostrador. Sin batea: esa es para el disco.
    <section className="paper flex max-w-lg flex-col items-start gap-4 rounded-[2px] px-6 py-8 shadow-[0_1px_2px_rgb(0_0_0/0.35),18px_28px_48px_-18px_rgb(0_0_0/0.7)] sm:px-10 sm:py-10">
      <h1 className="text-[30px] leading-tight sm:text-[40px]">Conectá tu Spotify</h1>
      <p className="text-[17px] leading-[1.55]">
        Para elegir tu Descubrimiento del día miramos qué escuchás. Solo
        leemos tus gustos: nunca publicamos nada en tu cuenta.
      </p>
      {/* role="alert" hace que el lector de pantalla lo lea apenas aparece,
          igual que los errores de Login y Gustos. */}
      {authError && (
        <p role="alert" className="text-[15px] leading-[1.5] text-destructive">
          {AVISOS[authError]}
        </p>
      )}
      <Button size="lg" onClick={login} className="mt-2">
        <span aria-hidden="true" className="size-2 rounded-full bg-spotify" />
        {authError ? 'Probar de nuevo' : 'Conectar Spotify'}
      </Button>
      <p className="text-[13px] text-muted">
        Por ahora solo funciona con las cuentas de Spotify habilitadas en la
        beta.
      </p>
    </section>
  )
}

export default ConnectSpotify

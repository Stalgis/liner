import { login } from '../lib'
import { Button } from '@/components/ui/button'

// Se muestra cuando el usuario ya entró a Liner pero todavía no conectó
// Spotify. Por ahora el Descubrimiento del día sale de su top de Spotify;
// cuando existan los Gustos elegidos a mano, conectar Spotify pasa a ser
// opcional (ver ADR 0001).
function ConnectSpotify() {
  return (
    <section className="flex max-w-lg flex-col items-start gap-4">
      <h1 className="text-4xl leading-tight">Conectá tu Spotify</h1>
      <p className="text-[15px] leading-6">
        Para elegir tu Descubrimiento del día miramos qué escuchás. Solo
        leemos tus gustos: nunca publicamos nada en tu cuenta.
      </p>
      <Button size="lg" onClick={login} className="mt-2">
        <span aria-hidden="true" className="size-2 rounded-full bg-spotify" />
        Conectar Spotify
      </Button>
      <p className="text-[13px] text-muted">
        Por ahora solo funciona con las cuentas de Spotify habilitadas en la
        beta.
      </p>
    </section>
  )
}

export default ConnectSpotify

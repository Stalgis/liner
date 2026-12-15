import { Music } from 'lucide-react'
import { login } from '../lib'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

// Se muestra cuando el usuario ya entró a Liner pero todavía no conectó
// Spotify. Por ahora el Descubrimiento del día sale de su top de Spotify;
// cuando existan los Gustos elegidos a mano, conectar Spotify pasa a ser
// opcional (ver ADR 0001).
function ConnectSpotify() {
  return (
    <Card className="w-full max-w-sm">
      <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
        <h2 className="text-xl font-semibold">Conectá tu Spotify</h2>
        <p className="text-sm text-subdued">
          Para elegir tu Descubrimiento del día miramos qué escuchás. Solo
          leemos tus gustos: nunca publicamos nada en tu cuenta.
        </p>
        <p className="text-xs text-muted-foreground">
          Por ahora solo funciona con las cuentas de Spotify habilitadas en la
          beta.
        </p>
        <Button size="pill" onClick={login}>
          <Music />
          Conectar Spotify
        </Button>
      </CardContent>
    </Card>
  )
}

export default ConnectSpotify

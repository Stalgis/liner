import { useEffect, useState } from 'react'
import { Logo } from '@/components/Logo'
import { DiscoveryView } from '@/components/DiscoveryView'
import { catalogNumber, dayHeading } from '@/lib/date'
import type { DailyPick, Track } from '@/types'
import { EXAMPLE_DATE, EXAMPLE_PICK } from '@/screen/landing/example'
import { Counter } from './Counter'
import type { Net } from './phase'

// Datos de prueba aislados, SOLO en desarrollo (App lo monta detrás de
// import.meta.env.DEV). Sirve para ver la escena sin sesión ni backend:
//   ?escena=lenta | instantanea | error | cache | larga | clara | saturada
// No llama a nada: la red se simula con timers.

import { type Scenario } from './devScenario'

// Texto de relleno para medir el layout. No son datos de los discos.
const FILLER =
  'Texto de prueba para medir la hoja con una nota larga: no describe este disco. Sirve para ver cómo corre el párrafo, dónde corta la línea y cómo se lee con el disco girando al costado.'

function testPick(album: string, artist: string, coverUrl: string, year: string): DailyPick {
  return {
    album,
    artist,
    year,
    genre: 'datos de prueba',
    hook: 'Gancho de prueba: una frase corta para medir el bloque de arriba del pliegue.',
    artistStory: FILLER,
    albumMoment: FILLER,
    worldContext: FILLER,
    whyYou: FILLER,
    listenFor: FILLER,
    coverUrl,
    spotifyUrl: 'https://open.spotify.com/',
  }
}

const PICKS: Record<Scenario, DailyPick> = {
  lenta: EXAMPLE_PICK,
  instantanea: EXAMPLE_PICK,
  error: EXAMPLE_PICK,
  cache: EXAMPLE_PICK,
  larga: testPick(
    'The Rise and Fall of Ziggy Stardust and the Spiders from Mars (2012 Remaster)',
    'David Bowie',
    'https://i.scdn.co/image/ab67616d0000b273c41f4e1133b0e6c5fcf58680',
    '1972',
  ),
  clara: testPick(
    'INSPIRATION INFORMATION',
    'Shuggie Otis',
    'https://i.scdn.co/image/ab67616d0000b273786dd6a3cfcdd09a5e8eafc8',
    '1974',
  ),
  saturada: testPick(
    'The Piper at the Gates of Dawn',
    'Pink Floyd',
    'https://i.scdn.co/image/ab67616d0000b2738ea452b06164855e4d164235',
    '1967',
  ),
}

// Lista de canciones de Machine Dreams, para no pedirla a Spotify.
const TRACKS: Track[] = [
  'A New', 'Looking Glass', 'My Step', 'Feather', 'Thunder Love', 'Never Never',
  'Runabout', 'Swimming', 'Blinking Pigs', 'Come Home', 'Fortune',
].map((name, i) => ({
  id: `t${i}`,
  disc: 1,
  n: i + 1,
  name,
  durationMs: [242, 295, 207, 294, 235, 217, 263, 219, 220, 253, 212][i] * 1000,
}))

// Cuánto tarda la "red" en cada caso (ms).
const DELAY: Record<Scenario, number> = {
  lenta: 10_000,
  instantanea: 90,
  error: 2_500,
  cache: 0,
  larga: 3_000,
  clara: 3_000,
  saturada: 3_000,
}

export function DevScene({ scenario }: { scenario: Scenario }) {
  const [attempt, setAttempt] = useState(0)
  const [net, setNet] = useState<Net>(scenario === 'cache' ? 'ready' : 'pending')

  useEffect(() => {
    if (scenario === 'cache') return
    setNet('pending')
    // El error falla la primera vez; al reintentar, sale bien.
    const fails = scenario === 'error' && attempt === 0
    const id = window.setTimeout(
      () => setNet(fails ? 'error' : 'ready'),
      DELAY[scenario],
    )
    return () => window.clearTimeout(id)
  }, [scenario, attempt])

  return (
    <Counter lightX="26%" lightY="300px">
      <header>
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Logo size={20} />
          <span className="font-mono text-xs text-muted">prueba: {scenario}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 pb-20 pt-8 sm:px-8 lg:pt-10">
        <DiscoveryView
          heading={dayHeading(EXAMPLE_DATE)}
          catalog={catalogNumber(EXAMPLE_DATE)}
          net={net}
          pick={net === 'ready' ? PICKS[scenario] : null}
          error={net === 'error' ? 'Error de prueba: el backend no respondió.' : null}
          onRetry={() => setAttempt((a) => a + 1)}
          initialTracks={PICKS[scenario] === EXAMPLE_PICK ? TRACKS : []}
        />
      </main>
    </Counter>
  )
}

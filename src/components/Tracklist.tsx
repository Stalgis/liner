import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import {
  albumIdFromUrl,
  fetchAlbumTracks,
  formatDuration,
  geniusSearchUrl,
  withSpotifyToken,
} from '../lib'
import type { Track } from '../types'
import { cn } from '@/lib/utils'

// La Lista de canciones, impresa en el dorso de la funda: número, título y
// duración, separados por líneas finas. Sin scroll propio: crece con el disco. Cada canción se despliega con un
// <details> nativo (teclado y lector de pantalla sin JS extra).
//
// Por ahora el desplegable lleva el link a la letra en Genius. Las Notas de
// canción de Claude llegan cuando el server tenga su endpoint.
//
// Si Spotify falla, la sección no aparece: el resto del disco sigue igual.

interface TracklistProps {
  spotifyUrl: string
  artist: string
  className?: string
  // Datos de prueba (solo desarrollo): se muestran sin pedir nada a Spotify.
  initialTracks?: Track[]
}

export function Tracklist({
  spotifyUrl,
  artist,
  className,
  initialTracks,
}: TracklistProps) {
  const [tracks, setTracks] = useState<Track[] | null>(initialTracks ?? null)

  useEffect(() => {
    if (initialTracks) return
    const albumId = albumIdFromUrl(spotifyUrl)
    if (!albumId) return

    // withSpotifyToken renueva el token si pasó la hora (y ante un 401), así
    // la lista no desaparece con la pestaña abierta mucho tiempo.
    const controller = new AbortController()
    withSpotifyToken((token) =>
      fetchAlbumTracks(token, albumId, controller.signal),
    )
      .then(setTracks)
      .catch((err) => {
        if (!controller.signal.aborted) console.error('[Tracklist]', err)
      })
    return () => controller.abort()
  }, [spotifyUrl, initialTracks])

  if (!tracks || tracks.length === 0) return null

  // Los discos dobles repiten los números: los separamos por disco.
  const discs = [...new Set(tracks.map((t) => t.disc))]

  return (
    <section
      id="canciones"
      aria-labelledby="canciones-titulo"
      className={cn(
        'paper scroll-mt-6 rounded-[2px] bg-elevated px-5 pb-3 pt-5 shadow-[0_1px_2px_rgb(0_0_0/0.35),14px_22px_40px_-18px_rgb(0_0_0/0.6)]',
        className,
      )}
    >
      <h2
        id="canciones-titulo"
        className="font-sans text-[13px] font-medium text-muted"
      >
        Canciones
      </h2>
      {discs.map((disc) => (
        <div key={disc}>
          {discs.length > 1 && (
            <p className="mt-4 font-mono text-xs text-muted">Disco {disc}</p>
          )}
          <ol className="mt-2">
            {tracks
              .filter((t) => t.disc === disc)
              .map((track) => (
                <li key={track.id} className="border-t border-border">
                  <details className="group">
                    <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[28px_minmax(0,1fr)_auto_16px] items-center gap-3 rounded-[2px] transition-colors duration-150 ease-out-liner hover:text-sello-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      <span className="font-mono text-xs tabular-nums text-muted">
                        {String(track.n).padStart(2, '0')}
                      </span>
                      <span className="truncate text-[15px]">{track.name}</span>
                      <span className="font-mono text-xs tabular-nums text-muted">
                        {formatDuration(track.durationMs)}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 text-muted transition-transform duration-150 ease-out-liner group-open:rotate-180"
                      />
                    </summary>
                    <div className="pb-3 pl-10">
                      <a
                        href={geniusSearchUrl(artist, track.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-subdued underline-offset-4 transition-colors duration-150 ease-out-liner hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Ver la letra en Genius
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                      </a>
                    </div>
                  </details>
                </li>
              ))}
          </ol>
        </div>
      ))}
    </section>
  )
}

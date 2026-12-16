// Helpers de la Lista de canciones del Descubrimiento del día. Funciones
// puras (sin fetch) para poder testearlas con node --test.

// El id del álbum sale del link de Spotify que ya trae el pick:
// https://open.spotify.com/album/{id}?si=...  →  {id}
export function albumIdFromUrl(url: string): string | null {
  const match = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]+)/.exec(url)
  return match ? match[1] : null
}

// Duración como en el dorso de un disco: 4:07, 12:30.
export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000)
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

// Liner no muestra letras (no tenemos licencia): manda a buscarlas a Genius.
export function geniusSearchUrl(artist: string, track: string): string {
  return `https://genius.com/search?q=${encodeURIComponent(`${artist} ${track}`)}`
}

// Shared TypeScript types and interfaces

// Datos del usuario que devuelve GET https://api.spotify.com/v1/me
export interface SpotifyUser {
  id: string
  display_name: string
  email: string
  images: { url: string }[]
  external_urls: { spotify: string }
}

// El "Descubrimiento del día" que devuelve nuestro backend (ver GLOSSARY.md).
// Los textos y datos los genera Claude; coverUrl y spotifyUrl salen de
// Spotify, y solo llega si el álbum está disponible ahí.
export interface DailyPick {
  album: string
  artist: string
  year: string
  genre: string
  hook: string
  artistStory: string
  albumMoment: string
  worldContext: string
  whyYou: string
  listenFor: string
  coverUrl: string
  spotifyUrl: string
}

// Una canción de la Lista de canciones del disco (sale de Spotify).
export interface Track {
  id: string
  disc: number
  n: number
  name: string
  durationMs: number
}

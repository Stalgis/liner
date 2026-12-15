// Lógica del "descubrimiento del día", compartida por:
//   - el server Express de desarrollo local (server/index.js)
//   - la función serverless de Vercel (api/daily.js)
// No depende de Express ni de Vercel: recibe el body ya parseado y devuelve
// { status, body } para que cada envoltorio lo mande como corresponda.

import Anthropic from '@anthropic-ai/sdk'

// El SDK toma la API key de process.env.ANTHROPIC_API_KEY automáticamente.
const anthropic = new Anthropic()

// OJO (serverless): estos Map viven EN MEMORIA del proceso. En Vercel cada
// invocación puede caer en una instancia distinta y las instancias se apagan,
// así que el cache y el historial son "best effort": ayudan mientras la
// instancia sigue caliente, pero no son persistentes. La persistencia real
// llegará con el historial en base de datos.
const dailyCache = new Map()
const pickHistory = new Map()
const MAX_HISTORY = 40

// Cada día rota un "tema" de época — todos sesgados al DESCUBRIMIENTO, no al
// disco obvio que un fan del género ya tiene escuchado.
const ERA_THEMES = [
  'un clásico de culto o injustamente olvidado (1950–1985), NO uno de los discos más famosos de la historia',
  'algo reciente y todavía poco conocido (de los últimos 2 años)',
  'una joya subvalorada de entre 1985 y 2010',
  'un artista poco masivo pero muy cercano a sus gustos (cualquier época)',
]

function dayNumber(dateStr) {
  return Math.floor(new Date(`${dateStr}T00:00:00`).getTime() / 86_400_000)
}

// ---------------------------------------------------------------------------
// Álbum disponible: confirmamos que el álbum que propuso Claude existe en
// Spotify (mismo artista y mismo título) y de ahí sacamos SOLO la tapa y el
// link. Ver "Álbum disponible" en GLOSSARY.md.
// ---------------------------------------------------------------------------

// Sufijos de edición que Spotify agrega al título y que no cambian el disco:
// "(Remastered 2011)", "[Deluxe Edition]", "- 2011 Remaster", etc.
const EDITION_WORDS =
  /remaster|deluxe|edition|expanded|anniversary|version|reissue|mono|stereo|bonus/

// Minúsculas y sin tildes: "Clube da Esquina" === "clube da esquína".
function basic(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

// Además de basic(), saca los sufijos de edición y la puntuación.
function normalizeTitle(str) {
  return basic(str)
    .replace(/[([][^)\]]*[)\]]/g, (part) => (EDITION_WORDS.test(part) ? ' ' : part))
    .replace(/\s+-\s+.*$/, (part) => (EDITION_WORDS.test(part) ? ' ' : part))
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function sameArtist(spotifyArtists, wanted) {
  const target = normalizeTitle(wanted)
  const names = spotifyArtists.map((a) => normalizeTitle(a.name))
  // Coincide uno solo ("Caetano Veloso") o todos juntos ("Simon & Garfunkel"
  // cuando Spotify los lista como dos artistas separados).
  return (
    names.includes(target) ||
    normalizeTitle(spotifyArtists.map((a) => a.name).join(' & ')) === target
  )
}

// Busca el álbum en Spotify con el token del usuario.
// Devuelve uno de:
//   { ok: true, coverUrl, spotifyUrl }
//   { ok: false, reason: 'not_found' | 'expired' | 'spotify_error' }
async function findOnSpotify({ album, artist }, token) {
  // Sacamos comillas para no romper la sintaxis de los filtros de búsqueda.
  const clean = (s) => s.replace(/"/g, '')
  const q = encodeURIComponent(
    `album:"${clean(album)}" artist:"${clean(artist)}"`,
  )

  let res
  try {
    res = await fetch(
      `https://api.spotify.com/v1/search?q=${q}&type=album&limit=10`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
  } catch (err) {
    console.error('[findOnSpotify] sin respuesta de Spotify:', err.message)
    return { ok: false, reason: 'spotify_error' }
  }

  if (res.status === 401) return { ok: false, reason: 'expired' }
  if (!res.ok) {
    console.error(`[findOnSpotify] Spotify respondió ${res.status}`)
    return { ok: false, reason: 'spotify_error' }
  }

  const data = await res.json()
  const wantedTitle = normalizeTitle(album)
  const candidates = (data.albums?.items ?? []).filter(
    (item) =>
      item?.external_urls?.spotify &&
      item.images?.length > 0 &&
      normalizeTitle(item.name) === wantedTitle &&
      sameArtist(item.artists ?? [], artist),
  )
  if (candidates.length === 0) return { ok: false, reason: 'not_found' }

  // Si hay varias ediciones (original, remaster, deluxe), preferimos la de
  // título exacto sin sufijos y, entre esas, la más vieja: lo más probable es
  // que sea la edición original de la que hablan las liner notes.
  const exact = basic(album)
  candidates.sort((a, b) => {
    const aExact = basic(a.name) === exact ? 0 : 1
    const bExact = basic(b.name) === exact ? 0 : 1
    if (aExact !== bExact) return aExact - bExact
    return (a.release_date ?? '').localeCompare(b.release_date ?? '')
  })
  const best = candidates[0]

  return {
    ok: true,
    coverUrl: best.images[0].url,
    spotifyUrl: best.external_urls.spotify,
  }
}

const SPOTIFY_ERRORS = {
  not_found: {
    status: 422,
    error:
      'Hoy te íbamos a proponer un disco que no está en Spotify. Tocá Reintentar y buscamos otro.',
  },
  expired: { status: 401, error: 'Tu sesión expiró, volvé a entrar.' },
  spotify_error: {
    status: 502,
    error: 'No pudimos consultar Spotify, probá de nuevo.',
  },
}

// Guardamos lo propuesto para no repetirlo en los próximos días.
function rememberPick(userId, seen, daily) {
  const updated = [...seen, `${daily.album} — ${daily.artist}`].slice(
    -MAX_HISTORY,
  )
  pickHistory.set(userId, updated)
}

// El frontend manda el token de Spotify como "Authorization: Bearer <token>".
export function bearerToken(header) {
  const match = /^Bearer\s+(.+)$/i.exec(header ?? '')
  return match ? match[1] : null
}

// Genera (o devuelve del cache) el descubrimiento del día.
// input = { userId, topArtists, topTracks, genres, date }
// spotifyToken = token del usuario (viene en el header Authorization)
// return = { status: number, body: object }
export async function generateDaily(input, spotifyToken) {
  try {
    const {
      userId = 'anon',
      topArtists = [],
      topTracks = [],
      genres = [],
      date,
    } = input ?? {}

    const today =
      typeof date === 'string' ? date : new Date().toISOString().slice(0, 10)

    console.log(
      `[daily] user=${userId} artists=${topArtists.length} tracks=${topTracks.length} genres=${genres.length}`,
    )

    if (topArtists.length === 0 && topTracks.length === 0) {
      return {
        status: 400,
        body: {
          error:
            'Esta cuenta no tiene suficiente historial de escucha en Spotify para recomendarte.',
        },
      }
    }

    // Estable por día: si ya lo generamos hoy, lo devolvemos sin llamar a Claude.
    const cacheKey = `${userId}:${today}`
    if (dailyCache.has(cacheKey)) {
      return { status: 200, body: { daily: dailyCache.get(cacheKey), cached: true } }
    }

    // Sin token no podemos confirmar que el álbum esté en Spotify: cortamos
    // antes de gastar una llamada a Claude.
    if (!spotifyToken) {
      return { status: 401, body: { error: SPOTIFY_ERRORS.expired.error } }
    }

    const theme = ERA_THEMES[dayNumber(today) % ERA_THEMES.length]
    const seen = pickHistory.get(userId) ?? []

    const taste =
      `Artistas favoritos: ${topArtists.join(', ') || '—'}\n` +
      `Canciones favoritas: ${topTracks.join(', ') || '—'}\n` +
      `Géneros que escucha: ${genres.join(', ') || '—'}` +
      (seen.length
        ? `\nYa recomendados (NO repitas ninguno): ${seen.join('; ')}`
        : '')

    const system = `Sos un curador musical experto, estilo "liner notes" (esos textos que venían en los vinilos contando la historia del disco). Tu trabajo es hacer DESCUBRIR música, no confirmar lo que el usuario ya conoce.

Elegí UN álbum como "descubrimiento del día". Debe ser algo que el usuario muy probablemente NO conoce todavía.

Reglas:
- Tiene que encajar con los géneros/estilos que ya escucha (o adyacentes). NUNCA un estilo que claramente no escucha.
- NO recomiendes ninguno de los artistas de su lista de favoritos. Buscá artistas ADYACENTES y menos masivos, que un fan de esos artistas amaría descubrir.
- EVITÁ los discos obvios, canónicos o "grandes éxitos" que cualquier fan del género ya tiene escuchados. Arriesgá: preferí joyas de culto, artistas de perfil bajo, escenas o subgéneros menos difundidos.
- El álbum de hoy debe ser: ${theme}.
- Usá SOLO datos que conozcas con certeza (año, sello, contexto histórico). Si no estás seguro de algún dato, elegí otro álbum que sí conozcas bien. NUNCA inventes álbumes, artistas ni años.

La idea es que ANTES de darle play entienda de dónde viene la música. Respondé ÚNICAMENTE con un JSON válido (sin markdown, sin texto extra) con este formato exacto:
{
  "album": "string",
  "artist": "string",
  "year": "string (año de lanzamiento)",
  "genre": "string",
  "hook": "una frase corta que enganche, en español",
  "artistStory": "quién es el artista/banda y de dónde viene, en español (2-3 frases)",
  "albumMoment": "en qué momento de su carrera sacó este disco y por qué importa, en español (2-3 frases)",
  "worldContext": "qué pasaba en el mundo o en la música en esa época, en español (1-2 frases)",
  "whyYou": "por qué se lo recomendamos según sus gustos, en español (1 frase)",
  "listenFor": "qué prestar atención al escucharlo, en español (1 frase)"
}`

    // Una sola llamada, sin web search: así entra holgado en el límite de
    // tiempo de la función serverless de Vercel (antes daba 504 por tardar).
    // effort 'low' recorta el "pensamiento" de Opus → más rápido y más barato.
    // OJO: el thinking gasta tokens del mismo max_tokens. Con 2000 se cortaba
    // el JSON (campos vacíos); 4000 deja lugar para pensar Y escribir todo.
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 4000,
      thinking: { type: 'adaptive' },
      output_config: { effort: 'low' },
      system,
      messages: [{ role: 'user', content: taste }],
    })

    if (response.stop_reason === 'refusal') {
      return { status: 422, body: { error: 'Claude rechazó la solicitud.' } }
    }

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')

    const match = text.match(/\{[\s\S]*\}/)
    if (!match) {
      return {
        status: 502,
        body: { error: 'Claude no devolvió un JSON válido.', raw: text },
      }
    }

    const proposed = JSON.parse(match[0])
    const found = await findOnSpotify(proposed, spotifyToken)

    if (!found.ok) {
      // Si no está en Spotify, igual lo anotamos como "ya propuesto" para que
      // al reintentar Claude no vuelva a sugerir el mismo disco. Si el que
      // falló fue Spotify (sesión vencida, caída), el álbum puede estar bien:
      // no lo anotamos.
      if (found.reason === 'not_found') {
        console.log(`[daily] no disponible en Spotify: ${proposed.album} — ${proposed.artist}`)
        rememberPick(userId, seen, proposed)
      }
      const { status, error } = SPOTIFY_ERRORS[found.reason]
      return { status, body: { error } }
    }

    // De Spotify tomamos SOLO la tapa y el link. Título, artista y AÑO quedan
    // los de Claude: el release_date de Spotify suele ser el de una reedición
    // o remaster (ej. 2011 para un disco de 1972) y contradiría las liner notes.
    const daily = {
      ...proposed,
      coverUrl: found.coverUrl,
      spotifyUrl: found.spotifyUrl,
    }
    dailyCache.set(cacheKey, daily)
    rememberPick(userId, seen, daily)

    return { status: 200, body: { daily, cached: false } }
  } catch (err) {
    console.error('Error en generateDaily:', err)
    return { status: 500, body: { error: err.message } }
  }
}

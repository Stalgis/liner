// Red falsa para los tests del Descubrimiento del día: un único `fetch` que
// responde según la URL, haciendo de Claude (api.anthropic.com) y de Spotify
// (api.spotify.com). Así los tests no usan red, ni API keys, ni gastan plata.
//
// IMPORTANTE: el SDK de Anthropic guarda la referencia a `fetch` al crear el
// cliente, y daily-core.js lo crea al importarse. Por eso hay que llamar a
// installFakeNetwork() ANTES de importar daily-core.js (con import()
// dinámico, no con un import estático arriba del archivo).

// Arma un álbum con la forma que devuelve la búsqueda de Spotify.
export function spotifyAlbum({
  id,
  name,
  artists,
  releaseDate = '2000',
  type = 'album',
}) {
  return {
    id,
    name,
    album_type: type,
    release_date: releaseDate,
    artists: artists.map((artistName) => ({ name: artistName })),
    images: [{ url: `https://img.example/${id}.jpg` }],
    external_urls: { spotify: `https://open.spotify.com/album/${id}` },
  }
}

// Liner notes de prueba: lo que Claude devuelve en el paso 2 (sin albumId).
export const LINER_NOTES = {
  year: '1972',
  genre: 'folk',
  hook: 'Un disco para escuchar de noche.',
  artistStory: 'Historia del artista.',
  albumMoment: 'El momento del disco.',
  worldContext: 'Qué pasaba en el mundo.',
  whyYou: 'Por qué a vos.',
  listenFor: 'Qué escuchar.',
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

// Instala el fetch falso y devuelve un controlador para configurarlo e
// inspeccionar lo que se le pidió. Cada test puede cambiar sus campos.
export function installFakeNetwork() {
  const network = {
    claude: {
      // Artistas que Claude propone en el paso 1.
      candidates: [],
      // id del álbum que Claude elige en el paso 2.
      pick: null,
      // Si es true, Claude rechaza la solicitud (stop_reason "refusal").
      refuse: false,
      // Cuerpos de los pedidos a /v1/messages, en orden.
      requests: [],
    },
    spotify: {
      // Álbumes por nombre de artista, tal como se buscan.
      catalog: {},
      // Código de estado para todas las búsquedas (200 = normal).
      status: 200,
      // Si es true, el fetch a Spotify falla como si no hubiera red.
      unreachable: false,
      // Artistas buscados, en orden.
      searches: [],
    },
  }

  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url)

    if (url.hostname === 'api.anthropic.com') {
      const body = JSON.parse(init.body)
      network.claude.requests.push(body)
      // El paso 1 (candidatos) es el que pide un JSON con "artists". El system
      // puede venir como string o como lista de bloques de texto.
      const system =
        typeof body.system === 'string'
          ? body.system
          : (body.system ?? []).map((block) => block.text).join('\n')
      const isCandidates = system.includes('"artists"')
      const answer = isCandidates
        ? { artists: network.claude.candidates }
        : { albumId: network.claude.pick, ...LINER_NOTES }
      return json({
        id: `msg_${network.claude.requests.length}`,
        type: 'message',
        role: 'assistant',
        model: body.model,
        content: network.claude.refuse
          ? []
          : [{ type: 'text', text: JSON.stringify(answer) }],
        stop_reason: network.claude.refuse ? 'refusal' : 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 50 },
      })
    }

    if (url.hostname === 'api.spotify.com') {
      if (network.spotify.unreachable) throw new TypeError('fetch failed')
      const artist = /artist:"(.*)"/.exec(url.searchParams.get('q'))?.[1]
      network.spotify.searches.push(artist)
      if (network.spotify.status !== 200) {
        return json({ error: { status: network.spotify.status } }, network.spotify.status)
      }
      return json({ albums: { items: network.spotify.catalog[artist] ?? [] } })
    }

    throw new Error(`Pedido inesperado en un test: ${url}`)
  }

  return network
}

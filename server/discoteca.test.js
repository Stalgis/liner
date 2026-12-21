// Tests de la Discoteca (discoteca.js): leer y guardar los Descubrimientos del
// día en la tabla `descubrimientos`. Supabase es falso (ver
// test-support/fake-network.js); acá además se anotan los pedidos para ver
// qué se le pidió a la base.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  FAKE_SUPABASE_URL,
  LINER_NOTES,
} from './test-support/fake-network.js'

process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
const network = installFakeNetwork()

// Envoltorio del fetch falso: anota cada pedido a la base y, si un test
// pone `dbStatus`, la base responde con ese error HTTP.
const requests = []
let dbStatus = null
const fakeFetch = globalThis.fetch
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url)
  if (url.pathname.startsWith('/rest/v1/')) {
    requests.push({
      url,
      method: init.method ?? 'GET',
      headers: new Headers(init.headers),
    })
    if (dbStatus) {
      return new Response(
        JSON.stringify({ message: 'error interno', code: 'XX000' }),
        {
          status: dbStatus,
          headers: { 'content-type': 'application/json' },
        },
      )
    }
  }
  return fakeFetch(input, init)
}

const { readDiscoteca, saveToDiscoteca } = await import('./discoteca.js')

beforeEach(() => {
  network.supabase.discoteca = []
  network.supabase.unreachable = false
  network.supabase.dbUnreachable = false
  requests.length = 0
  dbStatus = null
})

// Un Descubrimiento del día como lo arma daily-core.js.
const daily = (album, extra = {}) => ({
  album,
  artist: `Artista de ${album}`,
  ...LINER_NOTES,
  coverUrl: `https://img.example/${album}.jpg`,
  spotifyUrl: `https://open.spotify.com/album/${album}`,
  ...extra,
})

// Una fila de `descubrimientos` con sus columnas reales.
const row = (usuario, fecha, album) => ({
  usuario,
  fecha,
  album,
  artista: `Artista de ${album}`,
  anio: '1972',
  genero: 'folk',
  spotify_album_id: `id-${album}`,
  cover_url: `https://img.example/${album}.jpg`,
  spotify_url: `https://open.spotify.com/album/${album}`,
  liner_notes: {
    hook: 'Un disco para escuchar de noche.',
    artistStory: 'Historia del artista.',
    albumMoment: 'El momento del disco.',
    worldContext: 'Qué pasaba en el mundo.',
    whyYou: 'Por qué a vos.',
    listenFor: 'Qué escuchar.',
  },
})

// --- Leer -------------------------------------------------------------------

test('el de hoy vuelve como el DailyPick que espera el navegador (toDailyPick)', async () => {
  network.supabase.discoteca = [row('u1', '2026-12-19', 'Pink Moon')]

  const result = await readDiscoteca('u1', '2026-12-19')

  assert.equal(result.ok, true)
  assert.deepEqual(result.today, {
    album: 'Pink Moon',
    artist: 'Artista de Pink Moon',
    year: '1972',
    genre: 'folk',
    hook: 'Un disco para escuchar de noche.',
    artistStory: 'Historia del artista.',
    albumMoment: 'El momento del disco.',
    worldContext: 'Qué pasaba en el mundo.',
    whyYou: 'Por qué a vos.',
    listenFor: 'Qué escuchar.',
    coverUrl: 'https://img.example/Pink Moon.jpg',
    spotifyUrl: 'https://open.spotify.com/album/Pink Moon',
  })
})

test('toDailyPick tolera Liner notes incompletas: faltan campos, no se rompe', async () => {
  network.supabase.discoteca = [
    {
      ...row('u1', '2026-12-19', 'Bryter Layter'),
      liner_notes: { hook: 'Solo el gancho.' },
    },
  ]

  const { today } = await readDiscoteca('u1', '2026-12-19')

  assert.equal(today.hook, 'Solo el gancho.')
  assert.equal(today.whyYou, undefined)
  assert.equal(today.album, 'Bryter Layter')
})

test('sin uno de hoy, today es null y past trae los anteriores como "Álbum — Artista"', async () => {
  network.supabase.discoteca = [
    row('u1', '2026-12-17', 'Five Leaves Left'),
    row('u1', '2026-12-18', 'Bryter Layter'),
  ]

  const result = await readDiscoteca('u1', '2026-12-19')

  assert.deepEqual(result, {
    ok: true,
    today: null,
    past: [
      'Bryter Layter — Artista de Bryter Layter',
      'Five Leaves Left — Artista de Five Leaves Left',
    ],
  })
})

test('lee solo la Discoteca del usuario pedido, la más reciente primero y hasta 40 discos', async () => {
  network.supabase.discoteca = [
    row('otro', '2026-12-19', 'Ajeno'),
    row('u1', '2026-12-18', 'Propio'),
  ]

  const result = await readDiscoteca('u1', '2026-12-19')

  assert.deepEqual(result.past, ['Propio — Artista de Propio'])
  const [{ url, method }] = requests
  assert.equal(method, 'GET')
  assert.equal(url.pathname, '/rest/v1/descubrimientos')
  assert.equal(url.searchParams.get('usuario'), 'eq.u1')
  assert.equal(url.searchParams.get('order'), 'fecha.desc')
  assert.equal(url.searchParams.get('limit'), '40')
})

test('si Supabase no responde, leer devuelve { ok: false } y queda en el log', async (t) => {
  const logged = t.mock.method(console, 'error', () => {})
  network.supabase.dbUnreachable = true

  assert.deepEqual(await readDiscoteca('u1', '2026-12-19'), { ok: false })
  assert.equal(logged.mock.callCount(), 1)
})

test('si Supabase responde con un error HTTP, leer devuelve { ok: false }', async (t) => {
  t.mock.method(console, 'error', () => {})
  dbStatus = 500

  assert.deepEqual(await readDiscoteca('u1', '2026-12-19'), { ok: false })
})

// --- Guardar ----------------------------------------------------------------

test('guardar escribe una fila con las columnas de la tabla y solo las seis Liner notes', async () => {
  await saveToDiscoteca(
    'u1',
    '2026-12-19',
    'spotify-123',
    daily('Pink Moon', { albumId: 'no-va', remember: ['tampoco'] }),
  )

  assert.deepEqual(network.supabase.discoteca, [
    {
      usuario: 'u1',
      fecha: '2026-12-19',
      album: 'Pink Moon',
      artista: 'Artista de Pink Moon',
      anio: '1972',
      genero: 'folk',
      spotify_album_id: 'spotify-123',
      cover_url: 'https://img.example/Pink Moon.jpg',
      spotify_url: 'https://open.spotify.com/album/Pink Moon',
      liner_notes: {
        hook: LINER_NOTES.hook,
        artistStory: LINER_NOTES.artistStory,
        albumMoment: LINER_NOTES.albumMoment,
        worldContext: LINER_NOTES.worldContext,
        whyYou: LINER_NOTES.whyYou,
        listenFor: LINER_NOTES.listenFor,
      },
    },
  ])
})

test('guardar dos veces el mismo día deja el primero (upsert que ignora duplicados)', async () => {
  await saveToDiscoteca('u1', '2026-12-19', 'id-a', daily('Primero'))
  await saveToDiscoteca('u1', '2026-12-19', 'id-b', daily('Segundo'))

  assert.deepEqual(
    network.supabase.discoteca.map((r) => r.album),
    ['Primero'],
  )
  for (const { url, method, headers } of requests) {
    assert.equal(method, 'POST')
    assert.equal(url.searchParams.get('on_conflict'), 'usuario,fecha')
    assert.match(headers.get('prefer') ?? '', /resolution=ignore-duplicates/)
  }
})

test('lo guardado se lee igual: guardar y leer es ida y vuelta', async () => {
  const pick = daily('Pink Moon')
  await saveToDiscoteca('u1', '2026-12-19', 'id-pm', pick)

  const { today } = await readDiscoteca('u1', '2026-12-19')

  assert.deepEqual(today, pick)
})

test('si Supabase no responde, guardar no tira: el usuario igual recibe su disco', async (t) => {
  const logged = t.mock.method(console, 'error', () => {})
  network.supabase.dbUnreachable = true

  await assert.doesNotReject(
    saveToDiscoteca('u1', '2026-12-19', 'id', daily('X')),
  )
  assert.equal(logged.mock.callCount(), 1)
})

test('si Supabase responde con un error HTTP, guardar no tira y queda en el log', async (t) => {
  const logged = t.mock.method(console, 'error', () => {})
  dbStatus = 500

  await assert.doesNotReject(
    saveToDiscoteca('u1', '2026-12-19', 'id', daily('X')),
  )
  assert.equal(logged.mock.callCount(), 1)
  assert.deepEqual(network.supabase.discoteca, [])
})

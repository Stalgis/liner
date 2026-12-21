// Tests de humo de las funciones de Vercel (api/daily.js y api/buscar.js)
// con req/res falsos, como los que arma Vercel. Viven acá y no en api/
// porque Vercel publicaría cualquier archivo de api/ como un endpoint.
// Claude, Spotify y Supabase son falsos (ver test-support/fake-network.js).
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  linerTokenFor,
  spotifyArtist,
  FAKE_SUPABASE_URL,
} from './test-support/fake-network.js'

process.env.ANTHROPIC_API_KEY = 'test-key'
process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
process.env.VITE_SPOTIFY_CLIENT_ID = 'liner-client-id'
process.env.SPOTIFY_CLIENT_SECRET = 'liner-client-secret'
const network = installFakeNetwork()
const { default: daily } = await import('../api/daily.js')
const { default: buscar } = await import('../api/buscar.js')
console.log = () => {}

beforeEach(() => {
  network.claude.requests = []
  network.spotify.searches = []
  network.spotifyApp.searches = []
  network.spotifyApp.results = { artist: [], album: [] }
})

// Lo mínimo de la respuesta de Vercel que usan los handlers.
function fakeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

async function call(handler, req) {
  const res = fakeRes()
  await handler({ headers: {}, query: {}, ...req }, res)
  return res
}

const today = () => new Date().toISOString().slice(0, 10)
const validDaily = () => ({ date: today(), topArtists: ['Nick Drake'] })

// --- api/daily.js -------------------------------------------------------------

test('daily: cualquier método que no sea POST es un 405 con Allow: POST', async () => {
  for (const method of ['GET', 'PUT', 'DELETE', 'PATCH']) {
    const res = await call(daily, { method, body: validDaily() })
    assert.equal(res.statusCode, 405, method)
    assert.equal(res.headers.allow, 'POST')
    assert.deepEqual(res.body, { error: 'Método no permitido' })
  }
  assert.equal(network.claude.requests.length, 0)
})

test('daily: un body que no es JSON válido es un 400 sin detalles internos', async () => {
  const req = {
    method: 'POST',
    headers: {},
    get body() {
      throw new SyntaxError('Unexpected token } in JSON at position 3')
    },
  }
  const res = fakeRes()

  await daily(req, res)

  assert.equal(res.statusCode, 400)
  assert.deepEqual(res.body, { error: 'Pedido inválido.' })
  assert.equal(network.claude.requests.length, 0)
})

test('daily: un body vacío o con tipos raros es un 400 sin llamar a Claude', async () => {
  for (const body of [
    undefined,
    null,
    'hola',
    42,
    [],
    {},
    { topArtists: 'Nick Drake' },
  ]) {
    const res = await call(daily, { method: 'POST', body })
    assert.equal(res.statusCode, 400, JSON.stringify(body))
    assert.equal(typeof res.body.error, 'string')
  }
  assert.equal(network.claude.requests.length, 0)
})

test('daily: sin header Authorization (o con otro esquema) es un 401 sin llamar a Claude', async () => {
  for (const headers of [
    {},
    { 'x-spotify-token': 'token:alguien' },
    { authorization: 'Basic dXN1YXJpbzpjbGF2ZQ==' },
    { authorization: 'Bearer' },
  ]) {
    const res = await call(daily, {
      method: 'POST',
      headers,
      body: validDaily(),
    })
    assert.equal(res.statusCode, 401, JSON.stringify(headers))
    assert.deepEqual(res.body, {
      error: 'Tu sesión de Liner expiró. Volvé a entrar.',
    })
  }
  assert.equal(network.claude.requests.length, 0)
})

test('daily: con login de Liner pero sin X-Spotify-Token es un 401 sin llamar a Claude', async () => {
  const res = await call(daily, {
    method: 'POST',
    headers: { authorization: `Bearer ${await linerTokenFor('api-user')}` },
    body: validDaily(),
  })

  assert.equal(res.statusCode, 401)
  assert.equal(network.claude.requests.length, 0)
})

// --- api/buscar.js ------------------------------------------------------------

test('buscar: cualquier método que no sea GET es un 405 con Allow: GET', async () => {
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const res = await call(buscar, {
      method,
      query: { q: 'caetano', tipo: 'artista' },
    })
    assert.equal(res.statusCode, 405, method)
    assert.equal(res.headers.allow, 'GET')
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('buscar: sin q, con q vacío o con un tipo raro es un 400 sin llamar a Spotify', async () => {
  const headers = { authorization: `Bearer ${await linerTokenFor('api-user')}` }
  for (const query of [
    {},
    { tipo: 'artista' },
    { q: '  ', tipo: 'artista' },
    { q: 'x', tipo: 'cancion' },
    { q: ['a', 'b'], tipo: 'artista' },
  ]) {
    const res = await call(buscar, { method: 'GET', headers, query })
    assert.equal(res.statusCode, 400, JSON.stringify(query))
    assert.deepEqual(res.body, { error: 'Escribí qué querés buscar.' })
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('buscar: sin login de Liner es un 401 y no se usa la cuota de Spotify', async () => {
  for (const headers of [{}, { authorization: 'Bearer no.es.un-jwt' }]) {
    const res = await call(buscar, {
      method: 'GET',
      headers,
      query: { q: 'caetano', tipo: 'artista' },
    })
    assert.equal(res.statusCode, 401)
  }
  assert.equal(network.spotifyApp.searches.length, 0)
})

test('buscar: con login, un GET válido devuelve 200 y los resultados', async () => {
  network.spotifyApp.results.artist = [
    spotifyArtist({ id: 'cv', name: 'Caetano Veloso' }),
  ]

  const res = await call(buscar, {
    method: 'GET',
    headers: { authorization: `Bearer ${await linerTokenFor('api-user')}` },
    query: { q: 'caetano', tipo: 'artista' },
  })

  assert.equal(res.statusCode, 200)
  assert.deepEqual(
    res.body.resultados.map((r) => r.nombre),
    ['Caetano Veloso'],
  )
})

// Tests del tope de tamaño del body en api/daily.js (SEC-09). Viven acá y no
// en api/ porque Vercel publicaría cualquier archivo de api/ como endpoint.
// Claude, Spotify y Supabase son falsos (ver test-support/fake-network.js).
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { installFakeNetwork, FAKE_SUPABASE_URL } from './test-support/fake-network.js'
import { MAX_BODY_BYTES, bodyTooLarge } from './body-limit.js'

process.env.ANTHROPIC_API_KEY = 'test-key'
process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
const network = installFakeNetwork()
const { default: daily } = await import('../api/daily.js')
console.log = () => {}

beforeEach(() => {
  network.claude.requests = []
})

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

test('el tope es de 50 kb, como express.json({ limit: "50kb" }) en local', () => {
  assert.equal(MAX_BODY_BYTES, 50 * 1024)
})

test('bodyTooLarge decide solo por content-length', () => {
  assert.equal(bodyTooLarge({ 'content-length': String(MAX_BODY_BYTES) }), false)
  assert.equal(bodyTooLarge({ 'content-length': String(MAX_BODY_BYTES + 1) }), true)
  assert.equal(bodyTooLarge({ 'content-length': '5000000' }), true)
  // Sin el header (o con basura) no podemos saberlo: decide el límite de Vercel.
  assert.equal(bodyTooLarge({}), false)
  assert.equal(bodyTooLarge({ 'content-length': 'mucho' }), false)
  assert.equal(bodyTooLarge(undefined), false)
})

test('daily: un body de más de 50 kb es un 413 sin leer req.body ni llamar a Claude', async () => {
  let bodyRead = false
  const req = {
    method: 'POST',
    headers: { 'content-length': String(MAX_BODY_BYTES + 1) },
    get body() {
      bodyRead = true
      return {}
    },
  }
  const res = fakeRes()

  await daily(req, res)

  assert.equal(res.statusCode, 413)
  assert.deepEqual(res.body, { error: 'El pedido es demasiado grande.' })
  assert.equal(bodyRead, false)
  assert.equal(network.claude.requests.length, 0)
})

test('daily: un body chico sigue su camino normal (acá, 401 por falta de login)', async () => {
  const res = fakeRes()
  await daily(
    {
      method: 'POST',
      headers: { 'content-length': '120' },
      query: {},
      body: { date: new Date().toISOString().slice(0, 10), topArtists: ['Nick Drake'] },
    },
    res,
  )
  assert.equal(res.statusCode, 401)
})

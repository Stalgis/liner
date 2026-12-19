// Tests de verifyLinerToken (liner-auth.js): quién hace el pedido sale del
// token de sesión de Liner, con la firma verificada. Supabase es falso (ver
// test-support/fake-network.js): los tokens los firma el test con la clave
// del proyecto falso.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  linerTokenFor,
  FAKE_SUPABASE_URL,
} from './test-support/fake-network.js'

process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
const network = installFakeNetwork()
const { verifyLinerToken } = await import('./liner-auth.js')

beforeEach(() => {
  network.supabase.unreachable = false
  network.supabase.userChecks = 0
})

// Va PRIMERO: supabase-js guarda las claves públicas (JWKS) diez minutos
// después de la primera verificación, y a partir de ahí ya no necesita la red.
test('si Supabase no responde al pedir las claves públicas, es "unavailable" (503), no "invalid"', async (t) => {
  const logged = t.mock.method(console, 'error', () => {})
  network.supabase.unreachable = true

  const result = await verifyLinerToken(await linerTokenFor('sin-red'))

  assert.deepEqual(result, { ok: false, reason: 'unavailable' })
  assert.equal(logged.mock.callCount(), 1)
})

test('un token válido de Liner devuelve el id del usuario (el sub)', async () => {
  const result = await verifyLinerToken(await linerTokenFor('usuario-1'))

  assert.deepEqual(result, { ok: true, userId: 'usuario-1' })
})

test('con las claves ya guardadas, verificar no necesita la red', async () => {
  await verifyLinerToken(await linerTokenFor('calentar'))
  network.supabase.unreachable = true

  const result = await verifyLinerToken(
    await linerTokenFor('sin-red-pero-cacheado'),
  )

  assert.deepEqual(result, { ok: true, userId: 'sin-red-pero-cacheado' })
})

test('sin token (sin header Authorization) es "invalid" sin tocar la red', async () => {
  network.supabase.unreachable = true // si tocara la red, sería "unavailable"

  for (const token of [undefined, null, '']) {
    assert.deepEqual(await verifyLinerToken(token), {
      ok: false,
      reason: 'invalid',
    })
  }
})

test('un token vencido es "invalid"', async () => {
  const result = await verifyLinerToken(
    await linerTokenFor('vencido', { expired: true }),
  )

  assert.deepEqual(result, { ok: false, reason: 'invalid' })
})

test('un token firmado con otra clave (otro proyecto o inventado) es "invalid"', async () => {
  const result = await verifyLinerToken(
    await linerTokenFor('falso', { forged: true }),
  )

  assert.deepEqual(result, { ok: false, reason: 'invalid' })
})

test('algo que no es un JWT es "invalid"', async () => {
  for (const token of ['no.es.un-jwt', 'basura', 'a.b']) {
    assert.deepEqual(
      await verifyLinerToken(token),
      { ok: false, reason: 'invalid' },
      token,
    )
  }
})

test('un token firmado pero con aud distinto de "authenticated" es "invalid"', async () => {
  for (const aud of ['anon', 'otro-proyecto', undefined]) {
    const token = await linerTokenFor('aud-raro', { claims: { aud } })
    assert.deepEqual(
      await verifyLinerToken(token),
      { ok: false, reason: 'invalid' },
      String(aud),
    )
  }
})

test('un token firmado pero con role distinto de "authenticated" es "invalid"', async () => {
  for (const role of ['anon', 'service_role', undefined]) {
    const token = await linerTokenFor('rol-raro', { claims: { role } })
    assert.deepEqual(
      await verifyLinerToken(token),
      { ok: false, reason: 'invalid' },
      String(role),
    )
  }
})

test('un token firmado sin sub (o con un sub que no es texto) es "invalid"', async () => {
  for (const sub of [undefined, '', 42, null]) {
    const token = await linerTokenFor('x', { claims: { sub } })
    assert.deepEqual(
      await verifyLinerToken(token),
      { ok: false, reason: 'invalid' },
      String(sub),
    )
  }
})

test('un token sin kid no se acepta por su firma: se consulta a Supabase y es "invalid"', async () => {
  const result = await verifyLinerToken(
    await linerTokenFor('sin-kid', { kid: null }),
  )

  assert.deepEqual(result, { ok: false, reason: 'invalid' })
  assert.equal(network.supabase.userChecks, 1)
})

test('un token con una clave desconocida se consulta a Supabase y es "invalid"', async () => {
  const result = await verifyLinerToken(
    await linerTokenFor('kid-raro', { kid: 'otra-clave' }),
  )

  assert.deepEqual(result, { ok: false, reason: 'invalid' })
  assert.equal(network.supabase.userChecks, 1)
})

test('una clave desconocida con Supabase caído es "unavailable" (503)', async (t) => {
  t.mock.method(console, 'error', () => {})
  network.supabase.unreachable = true

  const result = await verifyLinerToken(
    await linerTokenFor('kid-raro', { kid: 'otra-clave' }),
  )

  assert.deepEqual(result, { ok: false, reason: 'unavailable' })
})

// verifyLinerToken sin SUPABASE_URL ni keys: no se puede verificar el login.
// (Archivo aparte: liner-auth.js decide si hay cliente al importarse.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  linerTokenFor,
} from './test-support/fake-network.js'

delete process.env.SUPABASE_URL
delete process.env.SUPABASE_SECRET_KEY
delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY
installFakeNetwork()
const { verifyLinerToken } = await import('./liner-auth.js')

test('sin Supabase configurado, un token es "unavailable" (503) y queda en el log', async (t) => {
  const logged = t.mock.method(console, 'error', () => {})

  const result = await verifyLinerToken(await linerTokenFor('sin-config'))

  assert.deepEqual(result, { ok: false, reason: 'unavailable' })
  assert.equal(logged.mock.callCount(), 1)
})

test('sin Supabase configurado, la falta de token sigue siendo "invalid" (401)', async () => {
  assert.deepEqual(await verifyLinerToken(undefined), {
    ok: false,
    reason: 'invalid',
  })
})

// La Discoteca en desarrollo local, sin SUPABASE_SECRET_KEY: no se guarda
// nada y queda vacía. (Archivo aparte: discoteca.js decide al importarse.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  FAKE_SUPABASE_URL,
} from './test-support/fake-network.js'

process.env.SUPABASE_URL = FAKE_SUPABASE_URL
delete process.env.SUPABASE_SECRET_KEY
const network = installFakeNetwork()
const { readDiscoteca, saveToDiscoteca } = await import('./discoteca.js')

test('sin la clave secreta, leer devuelve una Discoteca vacía sin tocar la red', async () => {
  network.supabase.unreachable = true // si tocara la red, fallaría

  assert.deepEqual(await readDiscoteca('u1', '2026-12-19'), {
    ok: true,
    today: null,
    past: [],
  })
})

test('sin la clave secreta, guardar no hace nada y no tira', async () => {
  await assert.doesNotReject(
    saveToDiscoteca('u1', '2026-12-19', 'id', { album: 'X', artist: 'Y' }),
  )
  assert.deepEqual(network.supabase.discoteca, [])
})

// Límites diarios en Vercel SIN las variables de Supabase: no se genera nada.
// (Archivo aparte: el modo se decide al importar el módulo.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installFakeNetwork, tokenFor } from './test-support/fake-network.js'

process.env.ANTHROPIC_API_KEY = 'test-key'
delete process.env.SUPABASE_URL
delete process.env.SUPABASE_SECRET_KEY
process.env.VERCEL = '1'
const network = installFakeNetwork()
const { generateDaily } = await import('./daily-core.js')
console.log = () => {}

test('en Vercel sin Supabase configurado, es un 503 sin llamar a Claude', async (t) => {
  t.mock.method(console, 'error', () => {})
  network.claude.candidates = ['Artista Fantasma']

  const { status } = await generateDaily(
    { date: new Date().toISOString().slice(0, 10), topArtists: ['Nick Drake'] },
    tokenFor('vercel-user'),
  )

  assert.equal(status, 503)
  assert.equal(network.claude.requests.length, 0)
})

// Límites diarios en Vercel SIN la clave secreta de Supabase: no se genera nada.
// (Archivo aparte: el modo se decide al importar el módulo.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  installFakeNetwork,
  linerTokenFor,
  tokenFor,
  FAKE_SUPABASE_URL,
} from './test-support/fake-network.js'

process.env.ANTHROPIC_API_KEY = 'test-key'
// El login de Liner se verifica con la URL y la key pública (como en local);
// lo que falta es la clave SECRETA, que es la que usan los límites.
process.env.SUPABASE_URL = FAKE_SUPABASE_URL
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
delete process.env.SUPABASE_SECRET_KEY
process.env.VERCEL = '1'
const network = installFakeNetwork()
const { generateDaily } = await import('./daily-core.js')
console.log = () => {}

test('en Vercel sin la clave secreta de Supabase, es un 503 sin llamar a Claude', async (t) => {
  t.mock.method(console, 'error', () => {})
  network.claude.candidates = ['Artista Fantasma']

  const { status } = await generateDaily(
    { date: new Date().toISOString().slice(0, 10), topArtists: ['Nick Drake'] },
    {
      linerToken: await linerTokenFor('vercel-user'),
      spotifyToken: tokenFor('vercel-user'),
    },
  )

  assert.equal(status, 503)
  assert.equal(network.claude.requests.length, 0)
})

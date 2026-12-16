// Límites diarios SIN la clave secreta de Supabase, en desarrollo local: se cuentan
// en memoria. (Archivo aparte: el modo se decide al importar el módulo, y
// node --test corre cada archivo en su propio proceso.)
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
delete process.env.VERCEL
const network = installFakeNetwork()
console.warn = () => {}
const { generateDaily } = await import('./daily-core.js')
console.log = () => {}

test('sin la clave secreta de Supabase en local, el tope de 5 Generaciones por usuario se cuenta en memoria', async () => {
  network.claude.candidates = ['Artista Fantasma']
  network.spotify.catalog = {}
  const request = {
    date: new Date().toISOString().slice(0, 10),
    topArtists: ['Nick Drake'],
  }

  const statuses = []
  for (let i = 0; i < 6; i++) {
    statuses.push((await generateDaily(request, {
      linerToken: await linerTokenFor('local-user'),
      spotifyToken: tokenFor('local-user'),
    })).status)
  }

  assert.deepEqual(statuses, [422, 422, 422, 422, 422, 429])
})

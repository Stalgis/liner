// Límites diarios SIN Supabase configurado, en desarrollo local: se cuentan
// en memoria. (Archivo aparte: el modo se decide al importar el módulo, y
// node --test corre cada archivo en su propio proceso.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installFakeNetwork, tokenFor } from './test-support/fake-network.js'

process.env.ANTHROPIC_API_KEY = 'test-key'
delete process.env.SUPABASE_URL
delete process.env.SUPABASE_SECRET_KEY
delete process.env.VERCEL
const network = installFakeNetwork()
console.warn = () => {}
const { generateDaily } = await import('./daily-core.js')
console.log = () => {}

test('sin Supabase en local, el tope de 5 Generaciones por usuario se cuenta en memoria', async () => {
  network.claude.candidates = ['Artista Fantasma']
  network.spotify.catalog = {}
  const request = {
    date: new Date().toISOString().slice(0, 10),
    topArtists: ['Nick Drake'],
  }

  const statuses = []
  for (let i = 0; i < 6; i++) {
    statuses.push((await generateDaily(request, tokenFor('local-user'))).status)
  }

  assert.deepEqual(statuses, [422, 422, 422, 422, 422, 429])
})

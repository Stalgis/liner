/// <reference types="node" />
// Tests de SEC-14: el `state` del login de Spotify. Lo generamos al salir
// hacia Spotify, lo guardamos junto al verifier y al volver tiene que ser el
// mismo. Si no, el ?code no es de un login que empezó este navegador.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { authErrorKind, redirectStateMatches, SpotifyAuthError } from './spotifyAuthError.ts'
import { SPOTIFY_STORAGE_KEYS } from './spotifyToken.ts'
import { clearPersonalData } from './storage.ts'

test('el state que vuelve igual al guardado es válido', () => {
  assert.equal(redirectStateMatches('abc123XYZ', 'abc123XYZ'), true)
})

test('un state distinto, faltante o vacío no es válido', () => {
  assert.equal(redirectStateMatches('abc123XYZ', 'otro'), false)
  assert.equal(redirectStateMatches('abc123XYZ', null), false)
  assert.equal(redirectStateMatches(null, 'abc123XYZ'), false)
  assert.equal(redirectStateMatches(null, null), false)
  assert.equal(redirectStateMatches('', ''), false)
  // Un prefijo no alcanza.
  assert.equal(redirectStateMatches('abc123XYZ', 'abc123'), false)
})

test('un state que no coincide es un motivo propio, no "desconocido"', () => {
  const err = new SpotifyAuthError('state-mismatch', 'El state no coincide')
  assert.equal(authErrorKind(err), 'state-mismatch')
})

test('el state guardado se borra con el resto de la conexión al cerrar sesión', () => {
  assert.equal(SPOTIFY_STORAGE_KEYS.state, 'spotify_auth_state')
  const store = new Map<string, string>([[SPOTIFY_STORAGE_KEYS.state, 's']])
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  } as unknown as Storage
  clearPersonalData(storage)
  assert.equal(store.has(SPOTIFY_STORAGE_KEYS.state), false)
})

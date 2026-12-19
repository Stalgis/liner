/// <reference types="node" />
// Tests de SEC-05: la conexión de Spotify guardada en el navegador es de una
// sola cuenta de Liner. Si la sesión termina sola o entra otra cuenta, se
// borra (y el siguiente no hereda el Spotify del anterior).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  decideSpotifyOwner,
  endsLinerSession,
  readSpotifyOwner,
  writeSpotifyOwner,
} from './spotifyOwner.ts'
import { clearPersonalData } from './storage.ts'
import { SPOTIFY_STORAGE_KEYS } from './spotifyToken.ts'

// Un localStorage mínimo, con las claves como propiedades propias (así
// Object.keys lo recorre igual que al de verdad).
class FakeStorage {
  [key: string]: unknown
  getItem(key: string): string | null {
    return Object.hasOwn(this, key) ? String(this[key]) : null
  }
  setItem(key: string, value: string) {
    this[key] = String(value)
  }
  removeItem(key: string) {
    delete this[key]
  }
}

test('cerrar la sesión de Liner (por la razón que sea) borra lo personal', () => {
  assert.equal(endsLinerSession('SIGNED_OUT'), true)
  for (const event of ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED']) {
    assert.equal(endsLinerSession(event), false, event)
  }
})

test('la misma cuenta de Liner conserva su Spotify', () => {
  assert.equal(decideSpotifyOwner('liner-a', 'liner-a'), 'keep')
})

test('otra cuenta de Liner no hereda el Spotify del anterior', () => {
  assert.equal(decideSpotifyOwner('liner-a', 'liner-b'), 'clear')
})

test('sin dueño anotado, quien está adentro se anota', () => {
  assert.equal(decideSpotifyOwner(null, 'liner-a'), 'claim')
  assert.equal(decideSpotifyOwner('', 'liner-a'), 'claim')
})

test('el dueño se guarda en el navegador y clearPersonalData lo borra con el token', () => {
  const storage = new FakeStorage() as unknown as Storage
  writeSpotifyOwner('liner-a', storage)
  storage.setItem(SPOTIFY_STORAGE_KEYS.refreshToken, 'r')
  assert.equal(readSpotifyOwner(storage), 'liner-a')

  clearPersonalData(storage)

  assert.equal(readSpotifyOwner(storage), null)
  assert.equal(storage.getItem(SPOTIFY_STORAGE_KEYS.refreshToken), null)
})

test('sin localStorage leer y escribir el dueño no falla', () => {
  const broken = {
    getItem(): never {
      throw new Error('no disponible')
    },
    setItem(): never {
      throw new Error('no disponible')
    },
  } as unknown as Storage
  assert.equal(readSpotifyOwner(broken), null)
  assert.doesNotThrow(() => writeSpotifyOwner('liner-a', broken))
})

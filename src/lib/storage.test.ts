/// <reference types="node" />
// Tests del guardado del Descubrimiento del día en el navegador. Corren en
// Node (`npm test`), que ejecuta este TypeScript directamente, con un
// localStorage falso.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addToHistory,
  clearPersonalData,
  loadDaily,
  loadHistory,
  saveDaily,
} from './storage.ts'
import type { DailyPick } from '../types'

// Como en el navegador: las claves guardadas son propiedades propias del
// objeto (por eso Object.keys(localStorage) las lista) y los métodos viven en
// el prototipo.
class FakeLocalStorage {
  // Las claves guardadas (los métodos también entran en este tipo).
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

// Un localStorage que falla en todo, como en algunos modos privados.
const brokenLocalStorage = {
  getItem(): never {
    throw new Error('localStorage no disponible')
  },
  setItem(): never {
    throw new Error('localStorage no disponible')
  },
  removeItem(): never {
    throw new Error('localStorage no disponible')
  },
}

function useLocalStorage(storage: object) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  })
}

const PICK: DailyPick = {
  album: 'Just Another Diamond Day',
  artist: 'Vashti Bunyan',
  year: '1970',
  genre: 'folk',
  hook: 'Un disco para escuchar de noche.',
  artistStory: 'Historia del artista.',
  albumMoment: 'El momento del disco.',
  worldContext: 'Qué pasaba en el mundo.',
  whyYou: 'Por qué a vos.',
  listenFor: 'Qué escuchar.',
  coverUrl: 'https://img.example/diamond.jpg',
  spotifyUrl: 'https://open.spotify.com/album/diamond',
}

beforeEach(() => useLocalStorage(new FakeLocalStorage()))

test('sin nada guardado no hay Descubrimiento del día', () => {
  assert.equal(loadDaily('user', '2026-12-15'), null)
})

test('el Descubrimiento del día de hoy se guarda y se vuelve a leer', () => {
  saveDaily('user', '2026-12-15', PICK)

  assert.deepEqual(loadDaily('user', '2026-12-15'), PICK)
})

test('al guardar se borran los días anteriores del usuario, pero no los de otros', () => {
  saveDaily('user', '2026-12-14', PICK)
  saveDaily('other-user', '2026-12-14', PICK)

  saveDaily('user', '2026-12-15', PICK)

  assert.equal(loadDaily('user', '2026-12-14'), null)
  assert.deepEqual(loadDaily('user', '2026-12-15'), PICK)
  assert.deepEqual(loadDaily('other-user', '2026-12-14'), PICK)
})

test('se ignora lo guardado con un formato viejo (sin tapa ni link) o con JSON roto', () => {
  const { coverUrl: _cover, spotifyUrl: _link, ...oldFormat } = PICK
  localStorage.setItem('liner:daily:user:2026-12-15', JSON.stringify(oldFormat))
  localStorage.setItem('liner:daily:user:2026-12-16', '{no es json')

  assert.equal(loadDaily('user', '2026-12-15'), null)
  assert.equal(loadDaily('user', '2026-12-16'), null)
})

test('el historial no repite entradas e ignora lo que no es texto', () => {
  addToHistory('user', ['Pink Moon — Nick Drake', 'Lookaftering — Vashti Bunyan'])
  addToHistory('user', ['Pink Moon — Nick Drake', 42, null, 'Artista Fantasma'])

  assert.deepEqual(loadHistory('user'), [
    'Pink Moon — Nick Drake',
    'Lookaftering — Vashti Bunyan',
    'Artista Fantasma',
  ])
})

test('una respuesta sin remember no cambia el historial', () => {
  addToHistory('user', ['Pink Moon — Nick Drake'])

  addToHistory('user', undefined)
  addToHistory('user', [])

  assert.deepEqual(loadHistory('user'), ['Pink Moon — Nick Drake'])
})

test('el historial guarda solo las últimas 40 entradas', () => {
  const entries = Array.from({ length: 50 }, (_, i) => `Disco ${i} — Artista`)

  addToHistory('user', entries)

  assert.deepEqual(loadHistory('user'), entries.slice(-40))
})

test('el historial de cada usuario es independiente', () => {
  addToHistory('user', ['Pink Moon — Nick Drake'])

  assert.deepEqual(loadHistory('other-user'), [])
})

test('sin localStorage (modo privado) nada falla: no hay nada guardado y guardar no hace nada', () => {
  useLocalStorage(brokenLocalStorage)

  assert.doesNotThrow(() => saveDaily('user', '2026-12-15', PICK))
  assert.doesNotThrow(() => addToHistory('user', ['Pink Moon — Nick Drake']))
  assert.equal(loadDaily('user', '2026-12-15'), null)
  assert.deepEqual(loadHistory('user'), [])
})

test('al cerrar sesión se borran el disco, el historial y la conexión con Spotify', () => {
  saveDaily('user', '2026-12-15', PICK)
  saveDaily('other-user', '2026-12-15', PICK)
  addToHistory('user', ['Pink Moon — Nick Drake'])
  localStorage.setItem('spotify_code_verifier', 'v')
  localStorage.setItem('spotify_access_token', 'a')
  localStorage.setItem('spotify_token_expires_at', '123')
  localStorage.setItem('spotify_refresh_token', 'r')
  // Lo que no es personal se queda.
  localStorage.setItem('liner:motion-paused', '1')
  localStorage.setItem('sb-proyecto-auth-token', 'de supabase')

  clearPersonalData()

  assert.deepEqual(Object.keys(localStorage).sort(), [
    'liner:motion-paused',
    'sb-proyecto-auth-token',
  ])
  assert.equal(loadDaily('user', '2026-12-15'), null)
  assert.equal(loadDaily('other-user', '2026-12-15'), null)
  assert.deepEqual(loadHistory('user'), [])
})

test('se puede pasar otro storage y sin localStorage no falla', () => {
  const other = new FakeLocalStorage()
  other.setItem('liner:history:user', '["x"]')
  clearPersonalData(other as unknown as Storage)
  assert.equal(other.getItem('liner:history:user'), null)

  useLocalStorage(brokenLocalStorage)
  assert.doesNotThrow(() => clearPersonalData())
})

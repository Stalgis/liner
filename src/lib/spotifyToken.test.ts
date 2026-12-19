/// <reference types="node" />
// Tests de las reglas del token de Spotify: cuándo usarlo, cuándo renovarlo
// y cuándo no queda otra que reconectar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  REFRESH_MARGIN_MS,
  SpotifyApiError,
  decideToken,
  parseTokenResponse,
  refreshFailureIsFinal,
  refreshRequestBody,
  shouldRetryAfterRefresh,
} from './spotifyToken.ts'

const NOW = 1_000_000_000

test('un token con más de un minuto de vida se usa tal cual', () => {
  const stored = {
    accessToken: 'abc',
    expiresAt: NOW + REFRESH_MARGIN_MS + 1,
    refreshToken: 'r',
  }
  assert.equal(decideToken(stored, NOW), 'valid')
})

test('un token que vence en menos de un minuto se renueva', () => {
  const stored = {
    accessToken: 'abc',
    expiresAt: NOW + REFRESH_MARGIN_MS - 1,
    refreshToken: 'r',
  }
  assert.equal(decideToken(stored, NOW), 'refresh')
})

test('un token vencido con refresh_token se renueva', () => {
  const stored = { accessToken: 'abc', expiresAt: NOW - 1, refreshToken: 'r' }
  assert.equal(decideToken(stored, NOW), 'refresh')
})

test('sin access token pero con refresh_token (recargó pasada la hora) se renueva', () => {
  const stored = { accessToken: null, expiresAt: 0, refreshToken: 'r' }
  assert.equal(decideToken(stored, NOW), 'refresh')
})

test('vencido y sin refresh_token: hay que reconectar', () => {
  const stored = { accessToken: 'abc', expiresAt: NOW - 1, refreshToken: null }
  assert.equal(decideToken(stored, NOW), 'reconnect')
})

test('sin nada guardado: hay que reconectar', () => {
  const stored = { accessToken: null, expiresAt: 0, refreshToken: null }
  assert.equal(decideToken(stored, NOW), 'reconnect')
})

test('un vencimiento corrupto (NaN) no cuenta como válido', () => {
  const stored = { accessToken: 'abc', expiresAt: NaN, refreshToken: null }
  assert.equal(decideToken(stored, NOW), 'reconnect')
})

test('la respuesta del canje guarda token, vencimiento y refresh_token', () => {
  const set = parseTokenResponse(
    { access_token: 'a1', expires_in: 3600, refresh_token: 'r1' },
    NOW,
  )
  assert.deepEqual(set, {
    accessToken: 'a1',
    expiresAt: NOW + 3_600_000,
    refreshToken: 'r1',
  })
})

test('si al renovar Spotify no manda refresh_token, se conserva el anterior', () => {
  const set = parseTokenResponse(
    { access_token: 'a2', expires_in: 3600 },
    NOW,
    'r-viejo',
  )
  assert.equal(set?.refreshToken, 'r-viejo')
})

test('si Spotify rota el refresh_token, se usa el nuevo', () => {
  const set = parseTokenResponse(
    { access_token: 'a2', expires_in: 3600, refresh_token: 'r-nuevo' },
    NOW,
    'r-viejo',
  )
  assert.equal(set?.refreshToken, 'r-nuevo')
})

test('sin expires_in se asume una hora', () => {
  const set = parseTokenResponse({ access_token: 'a' }, NOW)
  assert.equal(set?.expiresAt, NOW + 3_600_000)
})

test('una respuesta sin access_token no sirve', () => {
  assert.equal(parseTokenResponse({}, NOW), null)
  assert.equal(parseTokenResponse(null, NOW), null)
  assert.equal(parseTokenResponse('hola', NOW), null)
  assert.equal(parseTokenResponse({ access_token: '' }, NOW), null)
})

test('el pedido de renovación lleva grant_type, refresh_token y client_id (sin secret)', () => {
  const body = refreshRequestBody('cliente', 'r1')
  assert.equal(body.get('grant_type'), 'refresh_token')
  assert.equal(body.get('refresh_token'), 'r1')
  assert.equal(body.get('client_id'), 'cliente')
  assert.equal(body.has('client_secret'), false)
})

test('400 y 401 al renovar significan que el refresh_token ya no sirve', () => {
  assert.equal(refreshFailureIsFinal(400), true)
  assert.equal(refreshFailureIsFinal(401), true)
})

test('un 5xx o 429 al renovar es pasajero: no se borra nada', () => {
  assert.equal(refreshFailureIsFinal(500), false)
  assert.equal(refreshFailureIsFinal(503), false)
  assert.equal(refreshFailureIsFinal(429), false)
})

test('un 401 de la API se reintenta una sola vez tras renovar', () => {
  const err = new SpotifyApiError('vencido', 401)
  assert.equal(shouldRetryAfterRefresh(err, false), true)
  assert.equal(shouldRetryAfterRefresh(err, true), false)
})

test('otros errores no disparan una renovación', () => {
  const forbidden = new SpotifyApiError('x', 403)
  const serverError = new SpotifyApiError('x', 500)
  assert.equal(shouldRetryAfterRefresh(forbidden, false), false)
  assert.equal(shouldRetryAfterRefresh(serverError, false), false)
  assert.equal(shouldRetryAfterRefresh(new TypeError('red'), false), false)
})

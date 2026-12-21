/// <reference types="node" />
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SpotifyAuthError,
  authErrorKind,
  classifyHttpFailure,
  classifyRedirectError,
} from './spotifyAuthError.ts'

test('un 403 al leer el perfil es una cuenta fuera de la beta', () => {
  assert.equal(classifyHttpFailure('profile', 403), 'not-allowlisted')
})

test('otro status al leer el perfil es un error desconocido', () => {
  assert.equal(classifyHttpFailure('profile', 401), 'unknown')
  assert.equal(classifyHttpFailure('profile', 500), 'unknown')
})

test('cualquier falla al canjear el code es del canje del token', () => {
  assert.equal(classifyHttpFailure('token', 400), 'token-exchange')
  assert.equal(classifyHttpFailure('token', 403), 'token-exchange')
})

test('?error=access_denied es que el usuario canceló', () => {
  assert.equal(classifyRedirectError('access_denied'), 'denied')
  assert.equal(classifyRedirectError('invalid_scope'), 'unknown')
})

test('el motivo sale del SpotifyAuthError', () => {
  const err = new SpotifyAuthError('missing-verifier', 'Falta el verifier')
  assert.equal(authErrorKind(err), 'missing-verifier')
  assert.ok(err instanceof Error)
  assert.equal(err.message, 'Falta el verifier')
})

test('un error cualquiera (por ejemplo, sin internet) es desconocido', () => {
  assert.equal(authErrorKind(new TypeError('Failed to fetch')), 'unknown')
  assert.equal(authErrorKind('algo raro'), 'unknown')
})

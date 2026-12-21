/// <reference types="node" />
// Las frases de espera: cuál se muestra según el tiempo y la preferencia de
// movimiento.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WAITING_PHRASES, WAITING_STEP_MS, waitingPhrase } from './espera.ts'

test('arranca con la frase de siempre', () => {
  assert.equal(waitingPhrase(0, false), 'Buscando tu disco…')
  assert.equal(waitingPhrase(WAITING_STEP_MS - 1, false), 'Buscando tu disco…')
})

test('cambia cada paso', () => {
  assert.equal(waitingPhrase(WAITING_STEP_MS, false), WAITING_PHRASES[1])
  assert.equal(waitingPhrase(WAITING_STEP_MS * 2 + 500, false), WAITING_PHRASES[2])
})

test('al terminar la lista vuelve a empezar', () => {
  const n = WAITING_PHRASES.length
  assert.equal(waitingPhrase(WAITING_STEP_MS * n, false), WAITING_PHRASES[0])
  assert.equal(waitingPhrase(WAITING_STEP_MS * (n + 3), false), WAITING_PHRASES[3])
})

test('con movimiento reducido queda fija', () => {
  for (const ms of [0, WAITING_STEP_MS, WAITING_STEP_MS * 5, 999_999]) {
    assert.equal(waitingPhrase(ms, true), 'Buscando tu disco…')
  }
})

test('tiempos raros no rompen', () => {
  assert.equal(waitingPhrase(-100, false), WAITING_PHRASES[0])
  assert.equal(waitingPhrase(Number.NaN, false), WAITING_PHRASES[0])
  assert.equal(waitingPhrase(5000, false, []), '')
})

test('las frases son 6 a 8, distintas y sin signos de exclamación', () => {
  assert.ok(WAITING_PHRASES.length >= 6 && WAITING_PHRASES.length <= 8)
  assert.equal(new Set(WAITING_PHRASES).size, WAITING_PHRASES.length)
  for (const p of WAITING_PHRASES) {
    assert.ok(!p.includes('!') && !p.includes('¡'), p)
    assert.ok(p.endsWith('…'), p)
  }
})

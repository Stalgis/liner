/// <reference types="node" />
// La coreografía depende del estado de red, nunca al revés.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initialScene, nextScene, type SceneState } from './phase.ts'

const run = (state: SceneState, ...events: Parameters<typeof nextScene>[1][]) =>
  events.reduce((s, e) => nextScene(s, e), state)

test('con el disco en caché arranca en reposo, sin batea', () => {
  assert.deepEqual(initialScene('ready'), { phase: 'reposo', crateShown: false })
})

test('búsqueda larga: batea, encontrado, extracción, apertura, reposo', () => {
  let s = initialScene('pending')
  assert.equal(s.phase, 'espera')
  s = run(s, { type: 'grace' })
  assert.deepEqual(s, { phase: 'buscando', crateShown: true })
  s = run(s, { type: 'tick' }) // la batea no tiene fin propio: espera a la red
  assert.equal(s.phase, 'buscando')
  s = run(s, { type: 'net', net: 'ready' })
  assert.equal(s.phase, 'encontrado')
  s = run(s, { type: 'tick' })
  assert.equal(s.phase, 'extraccion')
  s = run(s, { type: 'tick' })
  assert.equal(s.phase, 'apertura')
  s = run(s, { type: 'tick' })
  assert.equal(s.phase, 'reposo')
})

test('respuesta casi instantánea: sin batea, apertura breve', () => {
  const s = run(initialScene('pending'), { type: 'net', net: 'ready' })
  assert.deepEqual(s, { phase: 'apertura', crateShown: false })
})

test('un error nunca levanta una funda', () => {
  const s = run(initialScene('pending'), { type: 'grace' }, { type: 'net', net: 'error' })
  assert.equal(s.phase, 'error')
  assert.equal(run(s, { type: 'tick' }).phase, 'error')
})

test('reintentar vuelve a esperar', () => {
  const s = run(initialScene('error'), { type: 'net', net: 'pending' })
  assert.deepEqual(s, { phase: 'espera', crateShown: false })
})

test('con movimiento reducido o pausado, el resultado va directo al reposo', () => {
  const buscando = run(initialScene('pending'), { type: 'grace' })
  assert.equal(nextScene(buscando, { type: 'net', net: 'ready' }, true).phase, 'reposo')
  const abriendo = { phase: 'apertura', crateShown: true } as const
  assert.equal(nextScene(abriendo, { type: 'still' }).phase, 'reposo')
})

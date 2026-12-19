/// <reference types="node" />
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createPendingSet,
  focusAfterRemoval,
  nextIndex,
  searchStatus,
} from './a11y.ts'

test('nextIndex: flechas avanzan, retroceden y dan la vuelta', () => {
  assert.equal(nextIndex('ArrowDown', 0, 3), 1)
  assert.equal(nextIndex('ArrowDown', 2, 3), 0)
  assert.equal(nextIndex('ArrowUp', 0, 3), 2)
  assert.equal(nextIndex('ArrowUp', 2, 3), 1)
})

test('nextIndex: sin foco previo arranca por el borde que corresponde', () => {
  assert.equal(nextIndex('ArrowDown', -1, 3), 0)
  assert.equal(nextIndex('ArrowUp', -1, 3), 2)
})

test('nextIndex: Home y End van a los extremos', () => {
  assert.equal(nextIndex('Home', 2, 4), 0)
  assert.equal(nextIndex('End', 0, 4), 3)
})

test('nextIndex: otras teclas o lista vacía devuelven null', () => {
  assert.equal(nextIndex('Enter', 0, 3), null)
  assert.equal(nextIndex('a', 0, 3), null)
  assert.equal(nextIndex('ArrowDown', -1, 0), null)
})

test('focusAfterRemoval: va al siguiente, o al anterior si era el último', () => {
  assert.equal(focusAfterRemoval([1, 2, 3], 1), 2)
  assert.equal(focusAfterRemoval([1, 2, 3], 2), 3)
  assert.equal(focusAfterRemoval([1, 2, 3], 3), 2)
})

test('focusAfterRemoval: null si no queda nada o no estaba', () => {
  assert.equal(focusAfterRemoval([7], 7), null)
  assert.equal(focusAfterRemoval([1, 2], 9), null)
})

test('createPendingSet: ignora el segundo start hasta el finish', () => {
  const p = createPendingSet<string>()
  assert.equal(p.start('a'), true)
  assert.equal(p.start('a'), false)
  assert.equal(p.has('a'), true)
  assert.equal(p.start('b'), true)
  p.finish('a')
  assert.equal(p.has('a'), false)
  assert.equal(p.start('a'), true)
})

test('searchStatus: anuncia buscando, vacío y cantidad', () => {
  const base = { query: 'caetano', searching: false, count: 0, error: false }
  assert.equal(searchStatus({ ...base, query: '  ' }), '')
  assert.equal(searchStatus({ ...base, searching: true }), 'Buscando…')
  assert.equal(searchStatus(base), 'No encontramos nada con eso.')
  assert.equal(searchStatus({ ...base, count: 1 }), '1 resultado.')
  assert.equal(searchStatus({ ...base, count: 5 }), '5 resultados.')
  assert.equal(searchStatus({ ...base, error: true }), '')
})

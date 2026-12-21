/// <reference types="node" />
// Tests de safeHttpsUrl en su módulo compartido (SEC-10): lo usan la
// Discoteca, el Descubrimiento del día y la funda del disco.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeHttpsUrl } from './url.ts'
import { safeHttpsUrl as desdeDiscoteca } from './discoteca.ts'

test('solo pasan URLs https', () => {
  assert.equal(safeHttpsUrl('https://i.scdn.co/image/abc'), 'https://i.scdn.co/image/abc')
  assert.equal(safeHttpsUrl('http://i.scdn.co/image/abc'), null)
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null)
  assert.equal(safeHttpsUrl('JaVaScRiPt:alert(1)'), null)
  assert.equal(safeHttpsUrl('data:text/html,<script>alert(1)</script>'), null)
  assert.equal(safeHttpsUrl('//evil.example/x'), null)
  assert.equal(safeHttpsUrl(''), null)
  assert.equal(safeHttpsUrl(undefined), null)
  assert.equal(safeHttpsUrl(42), null)
})

test('discoteca.ts la sigue exportando (mismos imports de antes)', () => {
  assert.equal(desdeDiscoteca, safeHttpsUrl)
})

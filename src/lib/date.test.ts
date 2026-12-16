/// <reference types="node" />
// El Descubrimiento del día es "uno por día" en el día del usuario, no en UTC.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogNumber, dayHeading, localDate } from './date.ts'

test('usa el día local del usuario, no el de UTC', () => {
  const tz = process.env.TZ
  process.env.TZ = 'Australia/Sydney' // UTC+11 en diciembre
  try {
    // 10:30 del 16 en Sídney = 23:30 del 15 en UTC.
    assert.equal(localDate(new Date('2026-12-15T23:30:00Z')), '2026-12-16')
  } finally {
    process.env.TZ = tz
  }
})

test('del otro lado de UTC también', () => {
  const tz = process.env.TZ
  process.env.TZ = 'America/Argentina/Buenos_Aires' // UTC-3
  try {
    // 22:00 del 15 en Buenos Aires = 01:00 del 16 en UTC.
    assert.equal(localDate(new Date('2026-12-16T01:00:00Z')), '2026-12-15')
  } finally {
    process.env.TZ = tz
  }
})

test('el número de catálogo es el día del año, con tres cifras', () => {
  assert.equal(catalogNumber('2026-12-16'), 'LN·2026·350')
  assert.equal(catalogNumber('2026-01-01'), 'LN·2026·001')
  assert.equal(catalogNumber('2028-12-31'), 'LN·2028·366') // año bisiesto
})

test('el título del día va en castellano y sin coma', () => {
  assert.equal(dayHeading('2026-12-16'), 'Miércoles 16 de diciembre')
})

/// <reference types="node" />
// El Descubrimiento del día es "uno por día" en el día del usuario, no en UTC.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogNumber,
  dayHeading,
  localDate,
  msUntilMidnight,
  untilMidnightText,
} from './date.ts'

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

// Corre fn con una zona horaria fija y la restaura al final.
function inTz(tz: string, fn: () => void) {
  const prev = process.env.TZ
  process.env.TZ = tz
  try {
    fn()
  } finally {
    process.env.TZ = prev
  }
}

test('falta para la medianoche local, no la de UTC', () => {
  inTz('Australia/Sydney', () => {
    // 22:00 del 16 en Sídney (UTC+11) = 11:00 del 16 en UTC.
    assert.equal(msUntilMidnight(new Date('2026-12-16T11:00:00Z')), 2 * 3_600_000)
  })
  inTz('America/Argentina/Buenos_Aires', () => {
    // 21:30 del 16 en Buenos Aires = 00:30 del 17 en UTC: ya es otro día en
    // UTC, pero faltan 2 h 30 min para la medianoche de acá.
    assert.equal(msUntilMidnight(new Date('2026-12-17T00:30:00Z')), 2.5 * 3_600_000)
  })
})

test('justo a medianoche empieza otro día entero', () => {
  inTz('America/Argentina/Buenos_Aires', () => {
    const now = new Date(2026, 11, 17, 0, 0, 0)
    assert.equal(msUntilMidnight(now), 24 * 3_600_000)
    assert.equal(untilMidnightText(now), 'faltan 24 h')
  })
})

test('cruza el cambio de mes y de año', () => {
  inTz('America/Argentina/Buenos_Aires', () => {
    assert.equal(msUntilMidnight(new Date(2026, 11, 31, 23, 0, 0)), 3_600_000)
    assert.equal(msUntilMidnight(new Date(2027, 1, 28, 23, 30, 0)), 1_800_000)
  })
})

test('el día del cambio de horario tiene 23 horas', () => {
  // En Sídney el 4 de octubre de 2026 a las 2:00 se adelanta a las 3:00.
  inTz('Australia/Sydney', () => {
    assert.equal(msUntilMidnight(new Date(2026, 9, 4, 0, 0, 0)), 23 * 3_600_000)
  })
})

test('el texto del tiempo restante', () => {
  inTz('America/Argentina/Buenos_Aires', () => {
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 18, 48, 0)), 'faltan 5 h 12 min')
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 19, 0, 0)), 'faltan 5 h')
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 23, 48, 0)), 'faltan 12 min')
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 23, 59, 0)), 'falta 1 min')
    // Con segundos sueltos redondea para arriba: nunca "0 min".
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 23, 59, 30)), 'falta 1 min')
    assert.equal(untilMidnightText(new Date(2026, 11, 16, 22, 59, 30)), 'faltan 1 h 1 min')
  })
})

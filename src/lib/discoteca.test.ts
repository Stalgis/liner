/// <reference types="node" />
// Tests de la Discoteca: de las filas de `descubrimientos` a la pared de
// discos. Lógica pura: corren en Node sin Supabase.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  agruparPorMes,
  armarDiscoteca,
  fechaLarga,
  isDiscotecaPath,
  ordenarDiscoteca,
  safeHttpsUrl,
  tituloMes,
  toDisco,
  toLinerNotes,
  type DescubrimientoRow,
} from './discoteca.ts'

// Una fila de ejemplo; cada test cambia lo que necesita.
function row(overrides: Partial<DescubrimientoRow> = {}): DescubrimientoRow {
  return {
    id: 1,
    fecha: '2026-12-16',
    album: 'Kind of Blue',
    artista: 'Miles Davis',
    anio: '1959',
    genero: 'Jazz modal',
    cover_url: 'https://i.scdn.co/image/abc',
    spotify_url: 'https://open.spotify.com/album/xyz',
    liner_notes: { hook: 'Cinco tipos y una tarde.', listenFor: 'El piano de Evans.' },
    ...overrides,
  }
}

test('una fila se convierte en un disco con nombres del front', () => {
  assert.deepEqual(toDisco(row()), {
    id: 1,
    fecha: '2026-12-16',
    album: 'Kind of Blue',
    artista: 'Miles Davis',
    anio: '1959',
    genero: 'Jazz modal',
    coverUrl: 'https://i.scdn.co/image/abc',
    spotifyUrl: 'https://open.spotify.com/album/xyz',
    notes: { hook: 'Cinco tipos y una tarde.', listenFor: 'El piano de Evans.' },
  })
})

test('solo pasan URLs https', () => {
  assert.equal(safeHttpsUrl('https://open.spotify.com/a'), 'https://open.spotify.com/a')
  assert.equal(safeHttpsUrl('http://open.spotify.com/a'), null)
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null)
  assert.equal(safeHttpsUrl('no es una url'), null)
  assert.equal(safeHttpsUrl(null), null)
  assert.equal(toDisco(row({ cover_url: 'data:image/png;base64,AAA' })).coverUrl, null)
})

test('de las Liner notes quedan solo los campos conocidos con texto', () => {
  assert.deepEqual(
    toLinerNotes({ hook: '  Hola ', whyYou: '', worldContext: 42, extra: 'x' }),
    { hook: 'Hola' },
  )
  assert.deepEqual(toLinerNotes(null), {})
  assert.deepEqual(toLinerNotes('texto'), {})
  assert.deepEqual(toLinerNotes(['hook']), {})
})

test('ordena de más nuevo a más viejo, y por id si empatan', () => {
  const discos = [
    row({ id: 1, fecha: '2026-11-30' }),
    row({ id: 2, fecha: '2026-12-16' }),
    row({ id: 3, fecha: '2026-12-01' }),
    row({ id: 4, fecha: '2026-12-16' }),
  ].map(toDisco)
  assert.deepEqual(
    ordenarDiscoteca(discos).map((d) => d.id),
    [4, 2, 3, 1],
  )
  // No toca la lista original.
  assert.deepEqual(
    discos.map((d) => d.id),
    [1, 2, 3, 4],
  )
})

test('agrupa por mes, con el título en castellano', () => {
  const meses = agruparPorMes(
    [
      row({ id: 3, fecha: '2026-12-16' }),
      row({ id: 2, fecha: '2026-12-01' }),
      row({ id: 1, fecha: '2026-11-30' }),
    ].map(toDisco),
  )
  assert.deepEqual(
    meses.map((m) => [m.clave, m.titulo, m.discos.map((d) => d.id)]),
    [
      ['2026-12', 'Diciembre de 2026', [3, 2]],
      ['2026-11', 'Noviembre de 2026', [1]],
    ],
  )
})

test('el mismo mes de otro año es otro grupo', () => {
  const meses = armarDiscoteca([
    row({ id: 1, fecha: '2025-12-10' }),
    row({ id: 2, fecha: '2026-12-10' }),
  ])
  assert.deepEqual(
    meses.map((m) => m.titulo),
    ['Diciembre de 2026', 'Diciembre de 2025'],
  )
})

test('sin filas, la Discoteca está vacía', () => {
  assert.deepEqual(armarDiscoteca([]), [])
})

test('las fechas no dependen de la zona horaria', () => {
  const tz = process.env.TZ
  process.env.TZ = 'America/Argentina/Buenos_Aires' // UTC-3
  try {
    assert.equal(fechaLarga('2026-12-01'), '1 de diciembre de 2026')
    assert.equal(tituloMes('2026-01'), 'Enero de 2026')
  } finally {
    process.env.TZ = tz
  }
})

test('reconoce la ruta de la Discoteca', () => {
  assert.equal(isDiscotecaPath('/discoteca'), true)
  assert.equal(isDiscotecaPath('/discoteca/'), true)
  assert.equal(isDiscotecaPath('/'), false)
  assert.equal(isDiscotecaPath('/discotecas'), false)
})

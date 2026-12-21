// La Discoteca (ver GLOSSARY.md): todos los Descubrimientos del día que
// recibió el usuario. Las filas viven en la tabla `descubrimientos` de
// Supabase; las escribe solo el backend y el navegador solo puede leer las
// suyas (RLS).
//
// Este archivo es lógica pura, sin React ni Supabase: convierte filas en
// discos, los ordena y los agrupa por mes. Así se puede probar con
// `node --test` sin red ni variables de entorno. La lectura en sí está en
// src/hooks/useDiscoteca.ts.

// La ruta de la pantalla. No hay router: App.tsx lee window.location.
export const DISCOTECA_PATH = '/discoteca'

// Las columnas que pide la pantalla. No pedimos `usuario` ni `creado_en`:
// no se muestran y RLS ya filtra por usuario.
export const DISCOTECA_COLUMNS =
  'id, fecha, album, artista, anio, genero, cover_url, spotify_url, liner_notes'

// Una fila de `descubrimientos`, tal como llega de Supabase (con las columnas
// de arriba). liner_notes es jsonb: no confiamos en su forma.
export interface DescubrimientoRow {
  id: number
  fecha: string // AAAA-MM-DD, el día local del usuario
  album: string
  artista: string
  anio: string
  genero: string
  cover_url: string | null
  spotify_url: string | null
  liner_notes: unknown
}

// Las Liner notes que puede traer la fila, en el orden en que se leen.
export const NOTE_FIELDS = [
  'hook',
  'artistStory',
  'albumMoment',
  'worldContext',
  'whyYou',
  'listenFor',
] as const
export type NoteField = (typeof NOTE_FIELDS)[number]
export type LinerNotes = Partial<Record<NoteField, string>>

// Un disco de la pared: lo que necesita la pantalla, con nombres en el
// idioma del front.
export interface Disco {
  id: number
  fecha: string
  album: string
  artista: string
  anio: string
  genero: string
  // null si la URL no es https: no la usamos ni como imagen ni como link.
  coverUrl: string | null
  spotifyUrl: string | null
  notes: LinerNotes
}

// Solo dejamos pasar URLs https. Las escribe el backend, pero igual: una
// URL `javascript:` en un href sería un agujero.
export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

// De liner_notes (jsonb) nos quedamos solo con los campos conocidos que
// sean texto con algo adentro. Cualquier otra cosa se ignora.
export function toLinerNotes(value: unknown): LinerNotes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const source = value as Record<string, unknown>
  const notes: LinerNotes = {}
  for (const field of NOTE_FIELDS) {
    const text = source[field]
    if (typeof text === 'string' && text.trim()) notes[field] = text.trim()
  }
  return notes
}

// Una fila → un disco.
export function toDisco(row: DescubrimientoRow): Disco {
  return {
    id: row.id,
    fecha: row.fecha,
    album: row.album,
    artista: row.artista,
    anio: row.anio,
    genero: row.genero,
    coverUrl: safeHttpsUrl(row.cover_url),
    spotifyUrl: safeHttpsUrl(row.spotify_url),
    notes: toLinerNotes(row.liner_notes),
  }
}

// De más nuevo a más viejo. Las fechas AAAA-MM-DD se ordenan bien como
// texto; si dos tuvieran la misma (no debería: hay uno por día), manda el id.
export function ordenarDiscoteca(discos: Disco[]): Disco[] {
  return [...discos].sort((a, b) =>
    a.fecha === b.fecha ? b.id - a.id : a.fecha < b.fecha ? 1 : -1,
  )
}

// Un mes de la pared: "Diciembre de 2026" y sus discos.
export interface MesDiscoteca {
  clave: string // AAAA-MM, sirve de key y de id
  titulo: string
  discos: Disco[]
}

// Parte una fecha AAAA-MM-DD en un instante UTC, para que el formato no
// dependa de la zona horaria de quien corre el código.
function utcDay(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d || 1))
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// "2026-12" → "Diciembre de 2026".
export function tituloMes(clave: string): string {
  const text = new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDay(`${clave}-01`))
  return capitalize(text)
}

// "2026-12-16" → "16 de diciembre de 2026", para la ficha y la tarjeta.
export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDay(fecha))
}

// Agrupa por mes, respetando el orden que ya traen los discos (ordenalos
// antes con ordenarDiscoteca).
export function agruparPorMes(discos: Disco[]): MesDiscoteca[] {
  const meses: MesDiscoteca[] = []
  for (const disco of discos) {
    const clave = disco.fecha.slice(0, 7)
    const ultimo = meses.at(-1)
    if (ultimo && ultimo.clave === clave) ultimo.discos.push(disco)
    else meses.push({ clave, titulo: tituloMes(clave), discos: [disco] })
  }
  return meses
}

// Todo junto: filas de Supabase → meses listos para la pared. Una lista
// vacía es el estado vacío de la pantalla.
export function armarDiscoteca(rows: DescubrimientoRow[]): MesDiscoteca[] {
  return agruparPorMes(ordenarDiscoteca(rows.map(toDisco)))
}

// ¿La ruta actual es la de la Discoteca? Acepta la barra final.
export function isDiscotecaPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === DISCOTECA_PATH
}

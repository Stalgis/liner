import { supabase } from './supabase'

// Los Gustos del usuario (ver GLOSSARY.md): entre 3 y 10 artistas y álbumes
// que eligió como punto de partida. Se leen y escriben DIRECTO en Supabase:
// las políticas de RLS de la tabla `gustos` dejan tocar solo los propios, y la
// base no deja pasar de 10.

export const MIN_GUSTOS = 3
export const MAX_GUSTOS = 10

export type TipoGusto = 'artista' | 'album'

// Un resultado de búsqueda (lo devuelve /api/buscar).
export interface ResultadoBusqueda {
  tipo: TipoGusto
  spotifyId: string
  nombre: string
  artista: string | null
  imagenUrl: string | null
}

// Un Gusto guardado: lo mismo, más su id en la tabla.
export interface Gusto extends ResultadoBusqueda {
  id: number
}

// La Preferencia: una condición fija, de una lista cerrada (o ninguna).
export const PREFERENCIAS = {
  en_espanol: 'En español',
  en_portugues: 'En portugués',
  en_ingles: 'En inglés',
} as const
export type Preferencia = keyof typeof PREFERENCIAS

interface GustoRow {
  id: number
  tipo: TipoGusto
  spotify_id: string
  nombre: string
  artista: string | null
  imagen_url: string | null
}

const toGusto = (row: GustoRow): Gusto => ({
  id: row.id,
  tipo: row.tipo,
  spotifyId: row.spotify_id,
  nombre: row.nombre,
  artista: row.artista,
  imagenUrl: row.imagen_url,
})

export async function loadGustos(): Promise<Gusto[]> {
  const { data, error } = await supabase
    .from('gustos')
    .select('id, tipo, spotify_id, nombre, artista, imagen_url')
    .order('creado_en')
  if (error) throw error
  return (data as GustoRow[]).map(toGusto)
}

export async function addGusto(r: ResultadoBusqueda): Promise<Gusto> {
  const { data, error } = await supabase
    .from('gustos')
    .insert({
      tipo: r.tipo,
      spotify_id: r.spotifyId,
      nombre: r.nombre,
      artista: r.artista,
      imagen_url: r.imagenUrl,
    })
    .select('id, tipo, spotify_id, nombre, artista, imagen_url')
    .single()
  if (error) throw error
  return toGusto(data as GustoRow)
}

export async function removeGusto(id: number): Promise<void> {
  const { error } = await supabase.from('gustos').delete().eq('id', id)
  if (error) throw error
}

export async function loadPreferencia(): Promise<Preferencia | null> {
  const { data, error } = await supabase
    .from('perfiles')
    .select('preferencia')
    .maybeSingle()
  if (error) throw error
  return (data?.preferencia as Preferencia | null) ?? null
}

export async function savePreferencia(userId: string, preferencia: Preferencia | null) {
  const { error } = await supabase
    .from('perfiles')
    .upsert({ usuario: userId, preferencia, actualizado_en: new Date().toISOString() })
  if (error) throw error
}

// Busca artistas o álbumes en Spotify a través de nuestro backend (que usa
// las credenciales de la app). Manda la sesión de Liner: sin ella, 401.
export async function searchCatalog(
  q: string,
  tipo: TipoGusto,
  signal?: AbortSignal,
): Promise<ResultadoBusqueda[]> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Tu sesión de Liner expiró. Volvé a entrar.')

  const params = new URLSearchParams({ q, tipo })
  const res = await fetch(`/api/buscar?${params}`, {
    headers: { Authorization: `Bearer ${data.session.access_token}` },
    signal,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `Error ${res.status}`)
  return body.resultados as ResultadoBusqueda[]
}

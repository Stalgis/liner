// La Discoteca (ver GLOSSARY.md): todos los Descubrimientos del día de un
// usuario, en la tabla `descubrimientos` de Supabase. La escribe SOLO el
// backend, con la clave secreta (el navegador solo puede leer la suya).
//
// Sirve para dos cosas acá:
//   - si el de hoy ya está guardado, se devuelve sin pagar otra Generación
//     (aunque lo haya armado otra instancia de Vercel o el server se reinicie);
//   - lo que ya está guardado no se vuelve a proponer.
//
// En desarrollo local, sin SUPABASE_SECRET_KEY, no se guarda nada: la
// Discoteca queda vacía y alcanza con la memoria del proceso.

import { createClient } from '@supabase/supabase-js'

const db =
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null

// Cuántos discos anteriores se miran para no repetir.
const MAX_PAST = 40

// Las Liner notes que se guardan en la columna liner_notes (jsonb).
const NOTE_FIELDS = ['hook', 'artistStory', 'albumMoment', 'worldContext', 'whyYou', 'listenFor']

// Lee la Discoteca reciente del usuario. Devuelve uno de:
//   { ok: true, today: DailyPick | null, past: ['Álbum — Artista', …] }
//   { ok: false }   Supabase no respondió
export async function readDiscoteca(userId, date) {
  if (!db) return { ok: true, today: null, past: [] }

  try {
    const { data, error } = await db
      .from('descubrimientos')
      .select('*')
      .eq('usuario', userId)
      .order('fecha', { ascending: false })
      .limit(MAX_PAST)
    if (error) throw error

    const todayRow = data.find((row) => row.fecha === date)
    return {
      ok: true,
      today: todayRow ? toDailyPick(todayRow) : null,
      past: data.map((row) => `${row.album} — ${row.artista}`),
    }
  } catch (err) {
    console.error('[discoteca] Supabase no respondió:', err.message ?? err)
    return { ok: false }
  }
}

// Guarda el Descubrimiento del día. Si ya había uno para ese día (otra
// instancia ganó la carrera), se deja el que estaba. Nunca falla: si no se
// puede guardar, el usuario igual recibe su disco y queda en el log.
export async function saveToDiscoteca(userId, date, spotifyAlbumId, daily) {
  if (!db) return
  try {
    const { error } = await db.from('descubrimientos').upsert(
      {
        usuario: userId,
        fecha: date,
        album: daily.album,
        artista: daily.artist,
        anio: daily.year,
        genero: daily.genre,
        spotify_album_id: spotifyAlbumId,
        cover_url: daily.coverUrl,
        spotify_url: daily.spotifyUrl,
        liner_notes: Object.fromEntries(NOTE_FIELDS.map((field) => [field, daily[field]])),
      },
      { onConflict: 'usuario,fecha', ignoreDuplicates: true },
    )
    if (error) throw error
  } catch (err) {
    console.error('[discoteca] No se pudo guardar:', err.message ?? err)
  }
}

// Una fila de `descubrimientos` → el DailyPick que espera el navegador.
function toDailyPick(row) {
  return {
    album: row.album,
    artist: row.artista,
    year: row.anio,
    genre: row.genero,
    ...Object.fromEntries(NOTE_FIELDS.map((field) => [field, row.liner_notes?.[field]])),
    coverUrl: row.cover_url,
    spotifyUrl: row.spotify_url,
  }
}

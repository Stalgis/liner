// Límites diarios de Generaciones (ver GLOSSARY.md): cada vez que Liner arma
// un Descubrimiento del día nuevo con Claude, termine bien o mal. Es lo que
// cuesta plata, así que hay un tope por usuario y otro para todo Liner, por
// día UTC.
//
// Los contadores viven en Supabase (tabla `generaciones` y función
// `empezar_generacion`, ver supabase/migrations/), para que valgan entre
// instancias de Vercel. Si Supabase no responde, NO se genera: dejar pasar
// abriría la puerta justo al abuso que esto frena.
//
// En desarrollo local, sin las variables de Supabase, se usa un contador en
// memoria. En Vercel, sin esas variables, se corta como si Supabase no
// respondiera.
//
// El módulo recibe un userId y no le importa de dónde sale (hoy, Spotify;
// con el login propio, el usuario de Liner).

import { createClient } from '@supabase/supabase-js'

export const LIMITE_POR_USUARIO = 5
export const LIMITE_GLOBAL = 100

const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
        // Cliente de servidor: sin sesión de usuario que guardar ni refrescar.
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null

const enVercel = Boolean(process.env.VERCEL)

if (!supabase && !enVercel) {
  console.warn(
    '[limites] Sin SUPABASE_URL / SUPABASE_SECRET_KEY: uso un contador en memoria (solo para desarrollo local).',
  )
}

// Intenta empezar una Generación para `userId`. Devuelve uno de:
//   { ok: true, finish(resultado) }   resultado = 'ok' | 'error'
//   { ok: false, reason: 'user_limit' | 'global_limit' | 'unavailable' }
// finish() nunca falla: si no puede anotar el resultado, solo lo loguea.
export async function startGeneration(userId) {
  if (supabase) return startInSupabase(userId)
  if (enVercel) {
    console.error('[limites] Faltan SUPABASE_URL / SUPABASE_SECRET_KEY en Vercel.')
    return { ok: false, reason: 'unavailable' }
  }
  return startInMemory(userId)
}

async function startInSupabase(userId) {
  let data
  try {
    const result = await supabase.rpc('empezar_generacion', {
      p_usuario: userId,
      p_tope_usuario: LIMITE_POR_USUARIO,
      p_tope_global: LIMITE_GLOBAL,
    })
    if (result.error) throw result.error
    data = result.data
  } catch (err) {
    console.error('[limites] Supabase no respondió:', err.message ?? err)
    return { ok: false, reason: 'unavailable' }
  }

  if (!data?.permitida) {
    return {
      ok: false,
      reason: data?.motivo === 'global' ? 'global_limit' : 'user_limit',
    }
  }

  return {
    ok: true,
    async finish(resultado) {
      try {
        const { error } = await supabase
          .from('generaciones')
          .update({ resultado })
          .eq('id', data.id)
        if (error) throw error
      } catch (err) {
        console.error('[limites] No se pudo anotar el resultado:', err.message ?? err)
      }
    },
  }
}

// --- Contador en memoria (solo desarrollo local) ---------------------------
const memory = { day: null, total: 0, byUser: new Map() }

function startInMemory(userId) {
  const today = new Date().toISOString().slice(0, 10)
  if (memory.day !== today) {
    memory.day = today
    memory.total = 0
    memory.byUser.clear()
  }
  if (memory.total >= LIMITE_GLOBAL) return { ok: false, reason: 'global_limit' }
  const used = memory.byUser.get(userId) ?? 0
  if (used >= LIMITE_POR_USUARIO) return { ok: false, reason: 'user_limit' }

  memory.total += 1
  memory.byUser.set(userId, used + 1)
  return { ok: true, async finish() {} }
}

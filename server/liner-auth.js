// Quién hace el pedido: el usuario de Liner (Supabase Auth, ver ADR 0001).
//
// El navegador manda el token de sesión de Liner (un JWT) en el header
// Authorization. Acá se verifica la FIRMA con las claves públicas del
// proyecto (JWKS, ES256) y de ahí sale el id del usuario: nunca del body.
// supabase-js (auth.getClaims) baja esas claves una vez y las cachea, así que
// verificar un token casi nunca necesita la red.

import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'

// Para leer las claves públicas alcanza cualquier key del proyecto: la
// secreta si está (producción), si no la publishable (desarrollo local).
const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY

const auth =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      }).auth
    : null

// Devuelve uno de:
//   { ok: true, userId }
//   { ok: false, reason: 'invalid' }      sin token, vencido, firma de otro
//                                         proyecto o inventado → 401
//   { ok: false, reason: 'unavailable' }  no se pudo verificar → 503
export async function verifyLinerToken(token) {
  if (!token) return { ok: false, reason: 'invalid' }
  if (!auth) {
    console.error('[login] Faltan SUPABASE_URL y una key de Supabase: no se puede verificar el login.')
    return { ok: false, reason: 'unavailable' }
  }

  let result
  try {
    result = await auth.getClaims(token)
  } catch (err) {
    console.error('[login] No se pudo verificar el token:', err.message ?? err)
    return { ok: false, reason: 'unavailable' }
  }

  if (result.error) {
    if (isAuthRetryableFetchError(result.error)) {
      console.error('[login] Supabase no respondió:', result.error.message)
      return { ok: false, reason: 'unavailable' }
    }
    return { ok: false, reason: 'invalid' }
  }

  // Además de la firma: tiene que ser la sesión de un usuario (no otro tipo
  // de token del proyecto) y traer su id.
  const claims = result.data?.claims
  if (
    claims?.aud !== 'authenticated' ||
    claims?.role !== 'authenticated' ||
    typeof claims?.sub !== 'string' ||
    claims.sub.length === 0
  ) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, userId: claims.sub }
}

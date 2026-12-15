import { createClient } from '@supabase/supabase-js'

// Cliente de Supabase para el navegador. Usa la publishable key, que es
// pública: lo que cada usuario puede leer o escribir lo deciden las políticas
// de Row Level Security de la base, no esta key.
// Las variables tienen que empezar con VITE_ para que Vite las deje llegar al
// navegador (ver .env.example).
const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY (ver .env.example)',
  )
}

export const supabase = createClient(url, publishableKey)

// Corta el build si falta config del navegador. Vite reemplaza las VITE_* al
// compilar: si faltan, el build pasa igual y la app explota recién en el
// navegador (pantalla negra en producción). Acá fallamos antes del deploy.
// Corre antes del build (npm run prebuild). Nunca imprime valores.
import { loadEnv } from 'vite'

const REQUIRED = [
  'VITE_SPOTIFY_CLIENT_ID',
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
]
// Prefijos de claves secretas: con VITE_ llegarían al navegador.
const SECRET_PREFIXES = ['sb_secret_', 'sk-ant-']

// Igual que vite build: .env, .env.local, .env.production y el entorno del proceso.
const env = loadEnv('production', process.cwd(), 'VITE_')

const missing = REQUIRED.filter((name) => !env[name]?.trim())
const leaked = Object.keys(env).filter((name) =>
  SECRET_PREFIXES.some((prefix) => env[name].startsWith(prefix)),
)

if (missing.length || leaked.length) {
  for (const name of missing) console.error(`✗ Falta ${name} (ver .env.example)`)
  for (const name of leaked)
    console.error(`✗ ${name} tiene una clave secreta: con VITE_ llegaría al navegador`)
  console.error('\nEn Vercel: Settings → Environment Variables, y redeploy sin build cache.')
  process.exit(1)
}
console.log(`✓ Variables del navegador: ${REQUIRED.length} presentes`)

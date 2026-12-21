// Revisa el .env local sin mostrar valores: qué variables de .env.example
// están, en qué archivo, y si tienen la forma esperada.
// Uso: npm run check:env
import { readFileSync, existsSync } from 'node:fs'
import dotenv from 'dotenv'

// Mismo orden que server/env.js y Vite: .env.local gana sobre .env.
const FILES = ['.env.local', '.env']
const PREFIX = {
  ANTHROPIC_API_KEY: 'sk-ant-',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_',
  SUPABASE_SECRET_KEY: 'sb_secret_',
  VITE_SUPABASE_URL: 'https://',
  SUPABASE_URL: 'https://',
  SUPABASE_JWKS_URL: 'https://',
}

const names = Object.keys(dotenv.parse(readFileSync('.env.example')))
const parsed = FILES.map((file) => [
  file,
  existsSync(file) ? dotenv.parse(readFileSync(file)) : {},
])

let problems = 0
for (const name of names) {
  const found = parsed.find(([, vars]) => name in vars)
  if (!found) {
    console.log(`✗ ${name}: no está en ${FILES.join(' ni ')}`)
    problems++
    continue
  }
  const [file, vars] = found
  const value = vars[name].trim()
  const shadowed = parsed.filter(([f, v]) => f !== file && name in v).map(([f]) => f)
  const note = shadowed.length ? ` (también en ${shadowed.join(', ')}, que se ignora)` : ''
  if (!value) {
    console.log(`✗ ${name}: vacía en ${file}${note}`)
    problems++
  } else if (PREFIX[name] && !value.startsWith(PREFIX[name])) {
    console.log(`✗ ${name}: en ${file}, pero no empieza con ${PREFIX[name]}${note}`)
    problems++
  } else {
    console.log(`✓ ${name}: ${file}, ${value.length} caracteres${note}`)
  }
}
process.exit(problems ? 1 : 0)

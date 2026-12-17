// Verifica que estén las diez fotos del local que sirve Counter
// (src/scene/Counter.tsx) y que cada una sea una imagen de verdad: existe,
// no está vacía y empieza con la firma de su formato (AVIF o WebP).
// Corre antes del build (npm run prebuild). No necesita codificadores:
// las fotos ya vienen versionadas en el repo.
//
// Uso: node scripts/check-disqueria-fotos.mjs [carpeta]
import { readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dir = resolve(process.argv[2] ?? 'public/images/disqueria')
const NAMES = [
  'escritorio-1280',
  'escritorio-1920',
  'escritorio-2560',
  'movil-720',
  'movil-1080',
]

// Firmas: AVIF es ISO-BMFF con "ftyp" y marca "avif"/"avis";
// WebP es "RIFF" ... "WEBP".
function kind(buf) {
  if (buf.length >= 12 && buf.toString('latin1', 4, 8) === 'ftyp') {
    const brands = buf.toString('latin1', 8, Math.min(buf.length, 64))
    if (/avi[fs]/.test(brands)) return 'avif'
  }
  if (
    buf.length >= 12 &&
    buf.toString('latin1', 0, 4) === 'RIFF' &&
    buf.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'webp'
  }
  return null
}

const problems = []
for (const name of NAMES) {
  for (const ext of ['avif', 'webp']) {
    const file = join(dir, `${name}.${ext}`)
    let size
    try {
      size = statSync(file).size
    } catch {
      problems.push(`falta ${name}.${ext}`)
      continue
    }
    if (size === 0) {
      problems.push(`${name}.${ext} está vacío`)
      continue
    }
    const found = kind(readFileSync(file))
    if (found !== ext) {
      problems.push(`${name}.${ext} no es ${ext.toUpperCase()} (${found ?? 'desconocido'})`)
    }
  }
}

if (problems.length) {
  console.error(`✗ Fotos del local en ${dir}:`)
  for (const p of problems) console.error(`  - ${p}`)
  console.error('Generalas con: bash scripts/disqueria-fotos.sh')
  process.exit(1)
}
console.log(`✓ Fotos del local: las 10 variantes están en ${dir}`)

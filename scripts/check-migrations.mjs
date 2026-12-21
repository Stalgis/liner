// Verifica que las migraciones nuevas de esta rama vayan DESPUÉS de todas las
// que ya están en la rama base. Si una rama trae una migración con timestamp
// anterior a la última aplicada, `supabase db push` la rechaza.
//
// Uso: node scripts/check-migrations.mjs [rama-base]   (default: origin/main)
import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const DIR = 'supabase/migrations'
const base = process.argv[2] ?? 'origin/main'
const stamp = (file) => file.split('_')[0]

const local = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()
const inBase = execFileSync('git', ['ls-tree', '--name-only', `${base}:${DIR}`], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((f) => f.endsWith('.sql'))
  .sort()

const errors = []

const seen = new Map()
for (const file of local) {
  const other = seen.get(stamp(file))
  if (other) errors.push(`${file} y ${other} tienen el mismo timestamp`)
  seen.set(stamp(file), file)
}

const lastInBase = inBase.at(-1)
const added = local.filter((f) => !inBase.includes(f))
for (const file of added) {
  if (lastInBase && stamp(file) <= stamp(lastInBase))
    errors.push(`${file} va antes de ${lastInBase}, que ya está en ${base}`)
}

if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`)
  console.error('\nRenombrá la migración con un timestamp posterior (UTC, AAAAMMDDhhmmss).')
  process.exit(1)
}
console.log(`✓ Migraciones: ${added.length} nuevas respecto de ${base}, en orden`)

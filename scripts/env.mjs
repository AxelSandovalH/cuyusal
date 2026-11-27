// Crea .env.local con la llave pública del Supabase local.
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const salida = execSync('supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
const valores = Object.fromEntries(
  [...salida.matchAll(/^([A-Z_]+)="?([^"\n]*)"?$/gm)].map((m) => [m[1], m[2]]),
)
const llave = valores.PUBLISHABLE_KEY ?? valores.ANON_KEY
if (!llave) {
  console.error('No encontré la llave pública. ¿Está corriendo Supabase? (supabase status)')
  process.exit(1)
}
writeFileSync('.env.local', `VITE_SUPABASE_ANON_KEY=${llave}\n`)
console.log('Listo: .env.local actualizado.')

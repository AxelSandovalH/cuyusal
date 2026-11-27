import { createClient } from '@supabase/supabase-js'

// En local, Vite reenvía /rest al Supabase de esta computadora (vite.config.ts).
const url = import.meta.env.VITE_SUPABASE_URL ?? window.location.origin
const llave = import.meta.env.VITE_SUPABASE_ANON_KEY

export const faltaConfiguracion = !llave

export const supabase = createClient(url, llave ?? 'sin-configurar', {
  auth: { persistSession: false, autoRefreshToken: false },
})

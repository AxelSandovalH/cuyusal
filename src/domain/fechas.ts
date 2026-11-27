import type { Fecha } from '../data/tipos.ts'

// Las fechas se manejan como texto AAAA-MM-DD; los cálculos usan UTC para
// que el horario del equipo no mueva un día.
const aUtc = (f: Fecha) => new Date(`${f}T00:00:00Z`)
const aTexto = (d: Date): Fecha => d.toISOString().slice(0, 10)

export function sumarDias(f: Fecha, dias: number): Fecha {
  const d = aUtc(f)
  d.setUTCDate(d.getUTCDate() + dias)
  return aTexto(d)
}

/** Lunes de la semana de la fecha dada (la semana va de lunes a domingo). */
export function inicioSemana(f: Fecha): Fecha {
  const diaSemana = aUtc(f).getUTCDay() // 0 = domingo
  return sumarDias(f, -((diaSemana + 6) % 7))
}

export const diasDeSemana = (lunes: Fecha): Fecha[] =>
  Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))

/** Fecha de hoy en México, igual que la usa la base de datos. */
export function hoy(ahora: Date = new Date()): Fecha {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(ahora)
}

const formato = (opciones: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', ...opciones })
  return (fecha: Fecha) => f.format(aUtc(fecha))
}

export const fechaCorta = formato({ day: 'numeric', month: 'short' })
export const fechaDia = formato({ weekday: 'short', day: 'numeric' })
export const fechaLarga = formato({ weekday: 'long', day: 'numeric', month: 'long' })
export const mesAnio = formato({ month: 'long', year: 'numeric' })

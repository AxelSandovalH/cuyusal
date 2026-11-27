import type { Datos, Fecha, Id, Registro, Tarifa } from '../data/tipos.ts'
import { diasDeSemana } from './fechas.ts'
import { sumar } from './formato.ts'

/**
 * Tarifa que aplica a un trabajo en una fecha. Gana la más específica
 * (producto y presentación > solo producto o presentación > general); entre
 * iguales de específicas, la presentación pesa más que el producto, y después
 * gana la vigencia más reciente.
 */
export function tarifaVigente(
  tarifas: Tarifa[],
  trabajo: { actividad_id: Id; producto_id: Id; presentacion_id: Id | null },
  fecha: Fecha,
): Tarifa | undefined {
  const peso = (t: Tarifa) => (t.presentacion_id === null ? 0 : 2) + (t.producto_id === null ? 0 : 1)
  return tarifas
    .filter(
      (t) =>
        t.actividad_id === trabajo.actividad_id &&
        t.vigente_desde <= fecha &&
        (t.producto_id === null || t.producto_id === trabajo.producto_id) &&
        (t.presentacion_id === null || t.presentacion_id === trabajo.presentacion_id),
    )
    .sort((a, b) => peso(b) - peso(a) || b.vigente_desde.localeCompare(a.vigente_desde))[0]
}

/** Importe en centavos, para no arrastrar errores de decimales. */
const centavos = (r: Registro) => Math.round(r.cantidad * r.tarifa_aplicada * 100 + 1e-7)

export const importe = (r: Registro) => centavos(r) / 100
export const totalPago = (registros: Registro[]) => sumar(registros.filter((r) => !r.anulado), centavos) / 100

export interface PagoTrabajador {
  trabajador_id: Id
  /** Un importe por día, de lunes a domingo. */
  porDia: number[]
  total: number
  registros: Registro[]
}

/** Pago por destajo de la semana que inicia en `lunes`. Ignora lo anulado. */
export function pagoSemanal(registros: Registro[], lunes: Fecha): PagoTrabajador[] {
  const dias = diasDeSemana(lunes)
  const deLaSemana = registros.filter((r) => !r.anulado && r.fecha >= dias[0] && r.fecha <= dias[6])
  const ids = [...new Set(deLaSemana.map((r) => r.trabajador_id))]
  return ids.map((trabajador_id) => {
    const suyos = deLaSemana.filter((r) => r.trabajador_id === trabajador_id)
    return {
      trabajador_id,
      porDia: dias.map((d) => totalPago(suyos.filter((r) => r.fecha === d))),
      total: totalPago(suyos),
      registros: suyos.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id),
    }
  })
}

/** Texto corto de un registro: "Envasado · Sal con ajo · 500 g". */
export function describirRegistro(datos: Datos, r: Registro): string {
  const actividad = datos.actividades.find((a) => a.id === r.actividad_id)?.nombre
  const lote = datos.lotes.find((l) => l.id === r.lote_id)
  const producto = datos.productos.find((p) => p.id === lote?.producto_id)?.nombre
  const presentacion = datos.presentaciones.find((p) => p.id === r.presentacion_id)?.nombre
  return [actividad, producto, presentacion].filter(Boolean).join(' · ')
}

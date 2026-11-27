import type { Datos, Id, Registro } from '../data/tipos.ts'
import { porId, sumar } from './formato.ts'

/** Registros vigentes que generan producto terminado. */
export function registrosDeEnvasado(datos: Datos): Registro[] {
  const ids = new Set(datos.actividades.filter((a) => a.suma_inventario).map((a) => a.id))
  return datos.registros_produccion.filter((r) => !r.anulado && ids.has(r.actividad_id))
}

export const kgDeBolsas = (datos: Datos, presentacionId: Id, bolsas: number) =>
  (porId(datos.presentaciones, presentacionId).gramos * bolsas) / 1000

/** Producto terminado de un lote, por presentación. */
export function inventarioDeLote(datos: Datos, loteId: Id) {
  const envasado = registrosDeEnvasado(datos).filter((r) => r.lote_id === loteId)
  const contenido = datos.tarima_contenido.filter((c) => c.lote_id === loteId)
  const presentacionDe = (lineaId: Id) => porId(datos.pedido_lineas, lineaId).presentacion_id
  return datos.presentaciones
    .map((p) => {
      const enTarima = contenido.filter((c) => presentacionDe(c.pedido_linea_id) === p.id)
      const envasadas = sumar(envasado.filter((r) => r.presentacion_id === p.id), (r) => r.cantidad)
      const emplayadas = sumar(enTarima, (c) => c.bolsas)
      const enviadas = sumar(
        enTarima.filter((c) => porId(datos.tarimas, c.tarima_id).fecha_envio !== null),
        (c) => c.bolsas,
      )
      return { presentacion: p, envasadas, emplayadas, enviadas, sinTarima: envasadas - emplayadas }
    })
    .filter((x) => x.envasadas > 0)
}

export const kgMermaRegistrada = (datos: Datos, loteId: Id) =>
  sumar(datos.mermas_sal.filter((m) => m.lote_id === loteId && !m.anulado), (m) => m.kg)

/** Kilos del lote: disponibles (sal seca + ingredientes − merma registrada), envasados y por envasar. */
export function balanceDeLote(datos: Datos, loteId: Id) {
  const lote = porId(datos.lotes, loteId)
  const ingredientes = sumar(
    datos.lote_ingredientes.filter((i) => i.lote_id === loteId),
    (i) => i.kg_limpio ?? 0,
  )
  const utiles = (lote.peso_seco_kg ?? 0) + ingredientes - kgMermaRegistrada(datos, loteId)
  const envasados = sumar(inventarioDeLote(datos, loteId), (x) =>
    kgDeBolsas(datos, x.presentacion.id, x.envasadas),
  )
  return { utiles, envasados, porEnvasar: utiles - envasados }
}

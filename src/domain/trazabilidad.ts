import type { Datos, Id, Pedido } from '../data/tipos.ts'
import { porId, sumar } from './formato.ts'

/** Peso húmedo nominal (sacos × kg por saco) de un lote. */
export function kgHumedos(datos: Datos, loteId: Id): number {
  return sumar(
    datos.lote_entradas.filter((le) => le.lote_id === loteId),
    (le) => le.sacos * porId(datos.entradas_sal, le.entrada_id).kg_por_saco,
  )
}

/** Porcentaje de peso perdido al secar y limpiar; `null` si no se ha pesado. */
export function mermaSecadoPct(datos: Datos, loteId: Id): number | null {
  const seco = porId(datos.lotes, loteId).peso_seco_kg
  const humedo = kgHumedos(datos, loteId)
  return seco === null || humedo === 0 ? null : ((humedo - seco) / humedo) * 100
}

export const sacosDisponibles = (datos: Datos, entradaId: Id) =>
  porId(datos.entradas_sal, entradaId).sacos -
  sumar(datos.lote_entradas.filter((le) => le.entrada_id === entradaId), (le) => le.sacos)

/** Entradas de las que proviene un lote. */
export const origenDeLote = (datos: Datos, loteId: Id) =>
  datos.lote_entradas
    .filter((le) => le.lote_id === loteId)
    .map((le) => ({ entrada: porId(datos.entradas_sal, le.entrada_id), sacos: le.sacos }))

/** Tarimas, pedidos y clientes a los que llegó un lote. */
export const destinoDeLote = (datos: Datos, loteId: Id) =>
  datos.tarima_contenido
    .filter((c) => c.lote_id === loteId)
    .map((c) => {
      const tarima = porId(datos.tarimas, c.tarima_id)
      const linea = porId(datos.pedido_lineas, c.pedido_linea_id)
      const pedido = porId(datos.pedidos, tarima.pedido_id)
      return {
        tarima,
        pedido,
        cliente: porId(datos.clientes, pedido.cliente_id),
        presentacion: porId(datos.presentaciones, linea.presentacion_id),
        bolsas: c.bolsas,
      }
    })
    .sort((a, b) => a.tarima.id - b.tarima.id)

/** Camino inverso: de un cliente a las tarimas, lotes y entradas que recibió. */
export function origenDeCliente(datos: Datos, clienteId: Id, tipo?: Pedido['tipo']) {
  const pedidos = new Set(
    datos.pedidos.filter((p) => p.cliente_id === clienteId && (!tipo || p.tipo === tipo)).map((p) => p.id),
  )
  return datos.tarimas
    .filter((t) => pedidos.has(t.pedido_id))
    .flatMap((tarima) =>
      datos.tarima_contenido
        .filter((c) => c.tarima_id === tarima.id)
        .map((c) => ({
          tarima,
          pedido: porId(datos.pedidos, tarima.pedido_id),
          lote: porId(datos.lotes, c.lote_id),
          bolsas: c.bolsas,
          entradas: origenDeLote(datos, c.lote_id).map((o) => o.entrada),
        })),
    )
}

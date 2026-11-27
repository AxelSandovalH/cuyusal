import type { Datos, Fecha, Id, Pedido } from '../data/tipos.ts'
import { porId, sumar } from './formato.ts'
import { kgDeBolsas, registrosDeEnvasado } from './inventario.ts'

/** Avance de cada producto de un pedido, en bolsas. */
export function avanceDePedido(datos: Datos, pedidoId: Id) {
  const envasado = registrosDeEnvasado(datos)
  return datos.pedido_lineas
    .filter((l) => l.pedido_id === pedidoId)
    .map((linea) => {
      const contenido = datos.tarima_contenido.filter((c) => c.pedido_linea_id === linea.id)
      return {
        linea,
        envasadas: sumar(envasado.filter((r) => r.pedido_linea_id === linea.id), (r) => r.cantidad),
        emplayadas: sumar(contenido, (c) => c.bolsas),
        enviadas: sumar(
          contenido.filter((c) => porId(datos.tarimas, c.tarima_id).fecha_envio !== null),
          (c) => c.bolsas,
        ),
        kg: kgDeBolsas(datos, linea.presentacion_id, linea.bolsas),
        importe: linea.bolsas * linea.precio_bolsa,
      }
    })
}

export type EstadoPedido = 'Pendiente' | 'En producción' | 'Listo para enviar' | 'Entrega parcial' | 'Entregado'

/** El estado se deduce de lo capturado; no se marca a mano. */
export function estadoDePedido(datos: Datos, pedidoId: Id): EstadoPedido {
  const lineas = avanceDePedido(datos, pedidoId)
  if (lineas.every((l) => l.enviadas >= l.linea.bolsas)) return 'Entregado'
  if (lineas.some((l) => l.enviadas > 0)) return 'Entrega parcial'
  if (lineas.every((l) => l.emplayadas >= l.linea.bolsas)) return 'Listo para enviar'
  if (lineas.some((l) => l.envasadas > 0 || l.emplayadas > 0)) return 'En producción'
  return 'Pendiente'
}

export const estaAtrasado = (datos: Datos, pedido: Pedido, hoy: Fecha) =>
  pedido.fecha_compromiso < hoy && estadoDePedido(datos, pedido.id) !== 'Entregado'

/** Bolsas pedidas, maquiladas y enviadas por cliente, producto y presentación. */
export function conteoPorCliente(datos: Datos, tipo: Pedido['tipo']) {
  const filas = new Map<string, { cliente_id: Id; producto_id: Id; presentacion_id: Id; pedidas: number; envasadas: number; enviadas: number }>()
  for (const pedido of datos.pedidos.filter((p) => p.tipo === tipo)) {
    for (const a of avanceDePedido(datos, pedido.id)) {
      const { producto_id, presentacion_id, bolsas } = a.linea
      const clave = `${pedido.cliente_id}-${producto_id}-${presentacion_id}`
      const fila = filas.get(clave) ?? { cliente_id: pedido.cliente_id, producto_id, presentacion_id, pedidas: 0, envasadas: 0, enviadas: 0 }
      fila.pedidas += bolsas
      fila.envasadas += a.envasadas
      fila.enviadas += a.enviadas
      filas.set(clave, fila)
    }
  }
  return [...filas.values()].sort(
    (a, b) => a.cliente_id - b.cliente_id || a.producto_id - b.producto_id || a.presentacion_id - b.presentacion_id,
  )
}

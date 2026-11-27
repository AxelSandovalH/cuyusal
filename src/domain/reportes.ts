import type { Datos, Fecha, Id, Pedido } from '../data/tipos.ts'
import { totalPago } from './destajo.ts'
import { diasDeSemana, sumarDias } from './fechas.ts'
import { porId, sumar } from './formato.ts'
import { kgDeBolsas } from './inventario.ts'
import { avanceDePedido, estadoDePedido } from './pedidos.ts'

/** Historial de un cliente: pedidos del más nuevo al más antiguo y totales. */
export function historialDeCliente(datos: Datos, clienteId: Id, tipo?: Pedido['tipo']) {
  const pedidos = datos.pedidos
    .filter((p) => p.cliente_id === clienteId && (!tipo || p.tipo === tipo))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
    .map((pedido) => {
      const lineas = avanceDePedido(datos, pedido.id)
      return {
        pedido,
        lineas,
        estado: estadoDePedido(datos, pedido.id),
        bolsas: sumar(lineas, (l) => l.linea.bolsas),
        kg: sumar(lineas, (l) => l.kg),
        importe: sumar(lineas, (l) => l.importe),
        importeEnviado: sumar(lineas, (l) => l.enviadas * l.linea.precio_bolsa),
      }
    })
  return {
    pedidos,
    bolsas: sumar(pedidos, (p) => p.bolsas),
    kg: sumar(pedidos, (p) => p.kg),
    importe: sumar(pedidos, (p) => p.importe),
    importeEnviado: sumar(pedidos, (p) => p.importeEnviado),
  }
}

/** Rendimiento de un trabajador en la semana que inicia en `lunes`. */
export function rendimientoSemanal(datos: Datos, trabajadorId: Id, lunes: Fecha) {
  const fin = sumarDias(lunes, 6)
  const registros = datos.registros_produccion.filter(
    (r) => !r.anulado && r.trabajador_id === trabajadorId && r.fecha >= lunes && r.fecha <= fin,
  )
  const porActividad = datos.actividades.map((actividad) => ({
    actividad,
    cantidad: sumar(registros.filter((r) => r.actividad_id === actividad.id), (r) => r.cantidad),
  }))
  const kgEnvasados = sumar(
    registros.filter((r) => porId(datos.actividades, r.actividad_id).suma_inventario),
    (r) => kgDeBolsas(datos, r.presentacion_id!, r.cantidad),
  )
  const diasTrabajados = diasDeSemana(lunes).filter((d) => registros.some((r) => r.fecha === d)).length
  const pago = totalPago(registros)
  return { porActividad, kgEnvasados, diasTrabajados, pago, pagoPorDia: diasTrabajados ? pago / diasTrabajados : 0 }
}

import type { Cliente, Datos, Fecha, Pedido } from '../data/tipos.ts'
import { porId, sumar } from './formato.ts'
import { historialDeCliente } from './reportes.ts'

/**
 * Cifras de cada cliente para el catálogo de un módulo (venta o maquila).
 * Primero quienes tienen entregas más próximas; al final quienes no tienen
 * pendientes o todavía no tienen pedidos de ese tipo.
 */
export function resumenDeClientes(datos: Datos, hoy: Fecha, tipo: Pedido['tipo']) {
  return datos.clientes
    .map((cliente: Cliente) => {
      const historial = historialDeCliente(datos, cliente.id, tipo)
      const lineas = historial.pedidos.flatMap((p) => p.lineas)
      const abiertos = historial.pedidos.filter((p) => p.estado !== 'Entregado')
      const lineasAbiertas = abiertos.flatMap((p) => p.lineas)
      return {
        cliente,
        pedidos: historial.pedidos.length,
        abiertos: abiertos.length,
        atrasados: abiertos.filter((p) => p.pedido.fecha_compromiso < hoy).length,
        proximaEntrega: abiertos.map((p) => p.pedido.fecha_compromiso).sort()[0] ?? null,
        bolsasPorEnvasar: sumar(lineasAbiertas, (l) => Math.max(0, l.linea.bolsas - l.envasadas)),
        /** Avance de envasado de los pedidos abiertos. */
        bolsasAbiertas: sumar(lineasAbiertas, (l) => l.linea.bolsas),
        bolsasEnvasadas: sumar(lineas, (l) => l.envasadas),
        bolsasPorEnviar: sumar(lineas, (l) => Math.max(0, l.linea.bolsas - l.enviadas)),
        kg: historial.kg,
        importe: historial.importe,
        // Todo lo que se puede escribir en el buscador.
        textoBusqueda: [
          cliente.nombre,
          ...historial.pedidos.flatMap((p) => [
            p.pedido.folio,
            ...p.lineas.map((l) => porId(datos.productos, l.linea.producto_id).nombre),
          ]),
        ].join(' | '),
      }
    })
    .sort(
      (a, b) =>
        (a.proximaEntrega ?? '9999').localeCompare(b.proximaEntrega ?? '9999') ||
        Number(a.pedidos === 0) - Number(b.pedidos === 0) ||
        a.cliente.nombre.localeCompare(b.cliente.nombre, 'es'),
    )
}

const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Todas las palabras buscadas deben aparecer, sin importar acentos ni mayúsculas. */
export function coincide(texto: string, busqueda: string): boolean {
  const donde = sinAcentos(texto)
  return sinAcentos(busqueda).split(/\s+/).filter(Boolean).every((palabra) => donde.includes(palabra))
}

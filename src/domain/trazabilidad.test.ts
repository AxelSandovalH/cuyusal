import { describe, expect, it } from 'vitest'
import { datosDePrueba } from './datosPrueba.ts'
import { balanceDeLote, inventarioDeLote } from './inventario.ts'
import { avanceDePedido, conteoPorCliente, estadoDePedido } from './pedidos.ts'
import { historialDeCliente, rendimientoSemanal } from './reportes.ts'
import { destinoDeLote, kgHumedos, mermaSecadoPct, origenDeCliente, origenDeLote, sacosDisponibles } from './trazabilidad.ts'

const datos = datosDePrueba()

describe('trazabilidad entrada → lote → tarima → cliente', () => {
  it('conoce las entradas de las que viene un lote', () => {
    expect(origenDeLote(datos, 1).map((o) => [o.entrada.folio, o.sacos])).toEqual([['ENT-001', 12], ['ENT-002', 8]])
  })

  it('calcula peso húmedo, merma de secado y sacos libres', () => {
    expect(kgHumedos(datos, 1)).toBe(1000)
    expect(mermaSecadoPct(datos, 1)).toBeCloseTo(10)
    expect(sacosDisponibles(datos, 1)).toBe(8)
    expect(sacosDisponibles(datos, 2)).toBe(2)
  })

  it('sigue el lote hasta cada cliente', () => {
    expect(destinoDeLote(datos, 1).map((d) => [d.tarima.folio, d.cliente.nombre, d.bolsas])).toEqual([
      ['TAR-001', 'Industrial', 600],
      ['TAR-002', 'Tienda', 150],
    ])
  })

  it('regresa del cliente a la entrada de sal', () => {
    const [envio, ...otros] = origenDeCliente(datos, 1)
    expect(otros).toHaveLength(0)
    expect(envio.lote.folio).toBe('LOT-001')
    expect(envio.entradas.map((e) => e.folio)).toEqual(['ENT-001', 'ENT-002'])
  })
})

describe('inventario del lote', () => {
  it('distingue envasado, emplayado, enviado y suelto (sin contar anulados)', () => {
    expect(inventarioDeLote(datos, 1).map((x) => ({ ...x, presentacion: x.presentacion.nombre }))).toEqual([
      { presentacion: '500 g', envasadas: 200, emplayadas: 150, enviadas: 0, sinTarima: 50 },
      { presentacion: '1 kg', envasadas: 600, emplayadas: 600, enviadas: 600, sinTarima: 0 },
    ])
  })

  it('cuadra los kilos', () => {
    expect(balanceDeLote(datos, 1)).toEqual({ utiles: 900, envasados: 700, porEnvasar: 200 })
  })
})

describe('pedidos y reportes', () => {
  it('mide el avance y deduce el estado', () => {
    expect(avanceDePedido(datos, 1)[0]).toMatchObject({ envasadas: 600, emplayadas: 600, enviadas: 600, kg: 600, importe: 6000 })
    expect(estadoDePedido(datos, 1)).toBe('Entregado')
    expect(estadoDePedido(datos, 2)).toBe('En producción')
  })

  it('cuenta bolsas de maquila por cliente y presentación', () => {
    expect(conteoPorCliente(datos, 'maquila')).toEqual([
      { cliente_id: 1, producto_id: 1, presentacion_id: 4, pedidas: 600, envasadas: 600, enviadas: 600 },
    ])
  })

  it('arma el historial del cliente', () => {
    const h = historialDeCliente(datos, 1)
    expect([h.pedidos.length, h.bolsas, h.kg, h.importe, h.importeEnviado]).toEqual([1, 600, 600, 6000, 6000])
  })

  it('resume el rendimiento semanal', () => {
    const r = rendimientoSemanal(datos, 1, '2026-11-23')
    expect(r.kgEnvasados).toBe(600)
    expect(r.pago).toBe(1740) // 600 × 2.50 + 300 × 0.80
    expect(r.diasTrabajados).toBe(1)
  })
})

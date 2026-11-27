import { describe, expect, it } from 'vitest'
import { costosDeLote, mermasDeLote, rentabilidadDeLote, ventasDeLote } from './costos.ts'
import { datosDePrueba } from './datosPrueba.ts'
import { balanceDeLote } from './inventario.ts'

// Lote 1: 12 sacos a $100 + 8 a $80 = $1,840; 1,000 kg húmedos, 900 secos.
const conInsumos = () => {
  const datos = datosDePrueba()
  datos.lote_insumos = [
    { id: 1, lote_id: 1, insumo_id: 1, fecha: '2026-11-24', cantidad: 800, cantidad_merma: 20, costo_unitario: 1.5, nota: null, anulado: false },
    { id: 2, lote_id: 1, insumo_id: 1, fecha: '2026-11-24', cantidad: 999, cantidad_merma: 99, costo_unitario: 9, nota: null, anulado: true },
  ]
  datos.mermas_sal = [
    { id: 1, lote_id: 1, fecha: '2026-11-24', kg: 45, motivo: 'Derrame', anulado: false },
    { id: 2, lote_id: 1, fecha: '2026-11-24', kg: 500, motivo: 'Error', anulado: true },
  ]
  return datos
}

describe('costos del lote', () => {
  it('suma sal, insumos (con su merma) y destajo, sin lo anulado', () => {
    expect(costosDeLote(conInsumos(), 1)).toEqual({
      sal: 1840,
      ingredientes: 0,
      insumos: 1230, // (800 + 20) × 1.50
      destajo: 2100, // 600 × 2.50 + 200 × 1.80 + 300 × 0.80
      total: 5170,
      faltantes: [],
    })
  })

  it('avisa cuando falta un costo en vez de tomarlo como cero en silencio', () => {
    const datos = conInsumos()
    datos.entradas_sal[1].costo_por_saco = null
    datos.ingredientes = [{ id: 1, nombre: 'Ajo' }]
    datos.lote_ingredientes = [
      { lote_id: 1, ingrediente_id: 1, kg_requerido: 10, merma_esperada_pct: 25, kg_comprado: 14, kg_limpio: 10, precio_kg: null },
    ]
    expect(costosDeLote(datos, 1).faltantes).toEqual(['Costo de la sal de ENT-002', 'Precio de Ajo'])
    expect(mermasDeLote(datos, 1).find((m) => m.concepto === 'Ajo')!.valor).toBeNull()
    expect(rentabilidadDeLote(datos, 1).definitiva).toBe(false)
  })
})

describe('ventas del lote', () => {
  it('separa enviado, por enviar y en bodega', () => {
    expect(ventasDeLote(datosDePrueba(), 1)).toEqual({
      enviada: 6000, // 600 × 10
      porEnviar: 1800, // 150 × 12
      enBodega: 600, // 50 bolsas del pedido sin tarima × 12
      total: 8400,
      bolsasSinPrecio: 0,
    })
  })

  it('no inventa precio para lo envasado sin pedido', () => {
    const datos = datosDePrueba()
    datos.registros_produccion[1].pedido_linea_id = null
    datos.tarima_contenido = datos.tarima_contenido.slice(0, 1)
    expect(ventasDeLote(datos, 1)).toMatchObject({ total: 6000, bolsasSinPrecio: 200 })
  })
})

describe('mermas del lote', () => {
  const mermas = mermasDeLote(conInsumos(), 1)

  it('valúa solo el exceso de la merma de secado', () => {
    // Se esperaban 920 kg secos (8 %) y salieron 900: 20 kg × $1,840 / 920 kg.
    expect(mermas[0]).toMatchObject({ concepto: 'Secado y limpieza', cantidad: 100, realPct: 10, esperadaPct: 8, valor: 40 })
  })

  it('incluye insumos dañados y sal perdida', () => {
    expect(mermas[1]).toMatchObject({ concepto: 'Bolsa', cantidad: 20, valor: 30 })
    expect(mermas[2]).toMatchObject({ concepto: 'Sal: Derrame', cantidad: 45, realPct: 5, valor: 92 })
    expect(mermas).toHaveLength(3)
  })

  it('separa lo que pasa de lo esperado en ingredientes', () => {
    const datos = datosDePrueba()
    datos.ingredientes = [{ id: 1, nombre: 'Ajo' }]
    datos.lote_ingredientes = [
      { lote_id: 1, ingrediente_id: 1, kg_requerido: 300, merma_esperada_pct: 25, kg_comprado: 400, kg_limpio: 280, precio_kg: 60 },
    ]
    expect(mermasDeLote(datos, 1)[1]).toMatchObject({ cantidad: 120, realPct: 30, valor: 7200, valorDeMas: 1200 })
  })

  it('la merma registrada reduce lo que queda por envasar', () => {
    expect(balanceDeLote(conInsumos(), 1)).toEqual({ utiles: 855, envasados: 700, porEnvasar: 155 })
  })

  it('al cerrar, lo no envasado queda como merma sin explicar', () => {
    const datos = conInsumos()
    expect(mermasDeLote(datos, 1).some((m) => m.concepto.startsWith('Sin envasar'))).toBe(false)
    datos.lotes[0].estado = 'cerrado'
    expect(mermasDeLote(datos, 1).at(-1)).toMatchObject({ cantidad: 155, valor: 316.89 })
  })
})

describe('ganancia del lote', () => {
  it('es venta menos costo, sin restar dos veces la merma', () => {
    const r = rentabilidadDeLote(conInsumos(), 1)
    expect(r.ganancia).toBe(3230) // 8,400 − 5,170
    expect(r.margenPct).toBe(38.45)
    expect(r.valorMerma).toBe(162) // 40 + 30 + 92
    expect(r.definitiva).toBe(false)
  })
})

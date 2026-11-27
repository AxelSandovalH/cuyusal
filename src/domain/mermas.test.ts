import { describe, expect, it } from 'vitest'
import type { LoteIngrediente } from '../data/tipos.ts'
import { calcularIngredientes, compararMerma, kgAComprar, kgRequeridos, mermaConjunta, mermaRealPct } from './mermas.ts'

const medido = (extra: Partial<LoteIngrediente> = {}): LoteIngrediente => ({
  lote_id: 1, ingrediente_id: 1, kg_requerido: 3, merma_esperada_pct: 25, kg_comprado: 4, kg_limpio: 3, precio_kg: null, ...extra,
})

describe('ingrediente a comprar', () => {
  it('reproduce el ejemplo del negocio: 10 kg de sal con ajo', () => {
    const limpio = kgRequeridos(10, 0.3)
    expect(limpio).toBe(3)
    expect(kgAComprar(limpio, 25)).toBe(4)
  })

  it('la merma se calcula sobre lo comprado, no sobre lo limpio', () => {
    expect(kgAComprar(100, 20)).toBe(125) // y no 120
  })

  it('sin merma se compra lo requerido', () => {
    expect(kgAComprar(7.5, 0)).toBe(7.5)
  })

  it('rechaza mermas imposibles', () => {
    expect(() => kgAComprar(1, 100)).toThrow()
    expect(() => kgAComprar(1, -1)).toThrow()
  })

  it('calcula una receta con dos ingredientes', () => {
    const receta = [
      { receta_id: 1, ingrediente_id: 3, kg_por_kg_sal: 0.15, merma_esperada_pct: 25 },
      { receta_id: 1, ingrediente_id: 4, kg_por_kg_sal: 0.15, merma_esperada_pct: 20 },
    ]
    expect(calcularIngredientes(receta, 920)).toEqual([
      { ingrediente_id: 3, kg_requerido: 138, merma_esperada_pct: 25, kg_a_comprar: 184 },
      { ingrediente_id: 4, kg_requerido: 138, merma_esperada_pct: 20, kg_a_comprar: 172.5 },
    ])
  })
})

describe('merma real contra esperada', () => {
  it('coincide cuando salió lo esperado', () => {
    expect(compararMerma(medido())).toEqual({ mermaReal: 25, mermaEsperada: 25, diferenciaPuntos: 0, kgDeMas: 0, kgFaltantes: 0 })
  })

  it('detecta merma de más y faltante', () => {
    const c = compararMerma(medido({ kg_comprado: 4, kg_limpio: 2.6 }))!
    expect(c.mermaReal).toBe(35)
    expect(c.diferenciaPuntos).toBe(10)
    expect(c.kgDeMas).toBe(0.4)
    expect(c.kgFaltantes).toBe(0.4)
  })

  it('queda pendiente si falta medir', () => {
    expect(compararMerma(medido({ kg_limpio: null }))).toBeNull()
    expect(mermaConjunta([medido({ kg_comprado: null, kg_limpio: null })])).toBeNull()
  })

  it('pondera varios ingredientes por kilos comprados', () => {
    const r = mermaConjunta([
      medido({ kg_comprado: 300, kg_limpio: 210, merma_esperada_pct: 25 }),
      medido({ ingrediente_id: 2, kg_comprado: 100, kg_limpio: 90, merma_esperada_pct: 5 }),
    ])
    expect(r).toEqual({ real: 25, esperada: 20, diferenciaPuntos: 5 })
  })

  it('no divide entre cero', () => {
    expect(() => mermaRealPct(0, 0)).toThrow()
  })
})

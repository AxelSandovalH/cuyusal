import type { LoteIngrediente, RecetaIngrediente } from '../data/tipos.ts'
import { sumar } from './formato.ts'

const dos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/** Kilos de ingrediente limpio que lleva una cantidad de sal. */
export const kgRequeridos = (kgSal: number, kgPorKgSal: number) => dos(kgSal * kgPorKgSal)

/**
 * Kilos a comprar para obtener `kgLimpios`. La merma es un porcentaje de lo
 * comprado: con 25 % de merma, para 3 kg limpios se compran 4 kg.
 */
export function kgAComprar(kgLimpios: number, mermaPct: number): number {
  if (mermaPct < 0 || mermaPct >= 100) throw new Error('La merma debe estar entre 0 y menos de 100 %.')
  return dos(kgLimpios / (1 - mermaPct / 100))
}

/** Merma real como porcentaje de lo comprado. */
export function mermaRealPct(kgComprado: number, kgLimpio: number): number {
  if (kgComprado <= 0) throw new Error('Los kilos comprados deben ser mayores a cero.')
  return dos(((kgComprado - kgLimpio) / kgComprado) * 100)
}

/** Ingredientes que necesita un lote según su receta y su peso seco. */
export function calcularIngredientes(receta: RecetaIngrediente[], kgSal: number) {
  return receta.map((i) => {
    const requerido = kgRequeridos(kgSal, i.kg_por_kg_sal)
    return {
      ingrediente_id: i.ingrediente_id,
      kg_requerido: requerido,
      merma_esperada_pct: i.merma_esperada_pct,
      kg_a_comprar: kgAComprar(requerido, i.merma_esperada_pct),
    }
  })
}

export interface Comparacion {
  mermaReal: number
  mermaEsperada: number
  /** Puntos porcentuales de más (positivo) o de menos (negativo). */
  diferenciaPuntos: number
  /** Kilos perdidos de más respecto a lo esperado sobre lo comprado. */
  kgDeMas: number
  /** Kilos limpios que faltaron para cumplir la receta (0 si alcanzó). */
  kgFaltantes: number
}

/** Merma real contra esperada; `null` mientras falte medir. */
export function compararMerma(i: LoteIngrediente): Comparacion | null {
  if (i.kg_comprado === null || i.kg_limpio === null) return null
  const mermaReal = mermaRealPct(i.kg_comprado, i.kg_limpio)
  return {
    mermaReal,
    mermaEsperada: i.merma_esperada_pct,
    diferenciaPuntos: dos(mermaReal - i.merma_esperada_pct),
    kgDeMas: dos(i.kg_comprado - i.kg_limpio - i.kg_comprado * (i.merma_esperada_pct / 100)),
    kgFaltantes: dos(Math.max(0, i.kg_requerido - i.kg_limpio)),
  }
}

/** Merma real y esperada de varios ingredientes, ponderada por kilos comprados. */
export function mermaConjunta(ingredientes: LoteIngrediente[]) {
  const medidos = ingredientes.filter((i) => i.kg_comprado !== null && i.kg_limpio !== null)
  if (medidos.length === 0) return null
  const comprado = sumar(medidos, (i) => i.kg_comprado!)
  const real = mermaRealPct(comprado, sumar(medidos, (i) => i.kg_limpio!))
  const esperada = dos(sumar(medidos, (i) => i.kg_comprado! * i.merma_esperada_pct) / comprado)
  return { real, esperada, diferenciaPuntos: dos(real - esperada) }
}

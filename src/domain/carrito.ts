import type { Articulo } from '../data/portal.ts'
import { sumar } from './formato.ts'

/** Cantidad de bolsas por artículo, con llave "producto-presentación". */
export type Carrito = Record<string, number>

export const MAXIMO_BOLSAS = 10000

export const llave = (a: Pick<Articulo, 'producto_id' | 'presentacion_id'>) => `${a.producto_id}-${a.presentacion_id}`

/** Fija la cantidad de un artículo; cero o un valor inválido lo quita. */
export function ponerCantidad(carrito: Carrito, clave: string, bolsas: number): Carrito {
  const limpio = Math.min(MAXIMO_BOLSAS, Math.floor(bolsas))
  const { [clave]: _, ...resto } = carrito
  return limpio > 0 ? { ...carrito, [clave]: limpio } : resto
}

/** Renglones del carrito con el precio actual; ignora lo que ya no se vende. */
export function resumenDeCarrito(carrito: Carrito, catalogo: Articulo[]) {
  const lineas = catalogo
    .filter((a) => carrito[llave(a)] > 0)
    .map((articulo) => {
      const bolsas = carrito[llave(articulo)]
      return { articulo, bolsas, importe: Math.round(bolsas * articulo.precio_bolsa * 100) / 100 }
    })
  return {
    lineas,
    bolsas: sumar(lineas, (l) => l.bolsas),
    total: sumar(lineas, (l) => Math.round(l.importe * 100)) / 100,
    kg: sumar(lineas, (l) => l.bolsas * l.articulo.gramos) / 1000,
  }
}

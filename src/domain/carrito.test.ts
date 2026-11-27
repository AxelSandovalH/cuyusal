import { describe, expect, it } from 'vitest'
import type { Articulo } from '../data/portal.ts'
import { MAXIMO_BOLSAS, ponerCantidad, resumenDeCarrito } from './carrito.ts'

const articulo = (producto_id: number, gramos: number, precio_bolsa: number): Articulo => ({
  producto_id, presentacion_id: 2, producto: 'Sal', tipo: 'grano', presentacion: `${gramos} g`, gramos, precio_bolsa,
})
const catalogo = [articulo(1, 250, 0.1), articulo(2, 500, 85)]

describe('carrito del portal', () => {
  it('agrega, cambia y quita', () => {
    const uno = ponerCantidad({}, '1-2', 3)
    expect(uno).toEqual({ '1-2': 3 })
    expect(ponerCantidad(uno, '1-2', 5)).toEqual({ '1-2': 5 })
    expect(ponerCantidad(uno, '1-2', 0)).toEqual({})
  })

  it('limpia cantidades inválidas', () => {
    expect(ponerCantidad({}, '1-2', 2.7)).toEqual({ '1-2': 2 })
    expect(ponerCantidad({ '1-2': 4 }, '1-2', -1)).toEqual({})
    expect(ponerCantidad({ '1-2': 4 }, '1-2', Number.NaN)).toEqual({})
    expect(ponerCantidad({}, '1-2', 999999)).toEqual({ '1-2': MAXIMO_BOLSAS })
  })

  it('suma importe y peso, e ignora lo que ya no está en el catálogo', () => {
    const r = resumenDeCarrito({ '1-2': 3, '2-2': 2, '9-9': 100 }, catalogo)
    expect(r.total).toBe(170.3)
    expect(r.bolsas).toBe(5)
    expect(r.kg).toBe(1.75)
    expect(r.lineas).toHaveLength(2)
  })
})

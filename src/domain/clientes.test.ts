import { describe, expect, it } from 'vitest'
import { coincide, resumenDeClientes } from './clientes.ts'
import { datosDePrueba } from './datosPrueba.ts'

describe('catálogo de clientes', () => {
  // En los datos de prueba: Industrial solo tiene maquila y Tienda solo venta.
  it('resume pedidos abiertos, atrasos y avance de su módulo', () => {
    const [tienda, industrial] = resumenDeClientes(datosDePrueba(), '2026-12-01', 'venta')
    expect(tienda).toMatchObject({
      pedidos: 1, abiertos: 1, atrasados: 1, proximaEntrega: '2026-11-30',
      bolsasAbiertas: 200, bolsasPorEnvasar: 0, bolsasPorEnviar: 200, importe: 2400,
    })
    // Su maquila no cuenta en ventas.
    expect(industrial).toMatchObject({ pedidos: 0, abiertos: 0, importe: 0 })
  })

  it('cuenta las bolsas maquiladas aparte de las ventas', () => {
    const [primero, segundo] = resumenDeClientes(datosDePrueba(), '2026-12-01', 'maquila')
    expect(primero).toMatchObject({
      cliente: { nombre: 'Industrial' }, pedidos: 1, abiertos: 0, atrasados: 0,
      proximaEntrega: null, bolsasEnvasadas: 600, bolsasPorEnviar: 0, importe: 6000,
    })
    expect(segundo).toMatchObject({ pedidos: 0, bolsasEnvasadas: 0 })
  })

  it('incluye a quien todavía no tiene pedidos', () => {
    const datos = datosDePrueba()
    datos.clientes.push({ id: 3, nombre: 'Nuevo', tipo: 'comercial' })
    expect(resumenDeClientes(datos, '2026-11-27', 'venta').find((r) => r.cliente.id === 3)).toMatchObject({ pedidos: 0, importe: 0 })
  })

  it('busca por nombre, folio o producto, sin acentos', () => {
    const texto = 'Comercializadora del Pacífico | PED-002 | Sal con maracuyá'
    expect(coincide(texto, 'pacifico')).toBe(true)
    expect(coincide(texto, 'ped-002')).toBe(true)
    expect(coincide(texto, '  MARACUYA comer ')).toBe(true)
    expect(coincide(texto, '')).toBe(true)
    expect(coincide(texto, 'industrial')).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import type { Tarifa } from '../data/tipos.ts'
import { registro } from './datosPrueba.ts'
import { pagoSemanal, tarifaVigente, totalPago } from './destajo.ts'
import { hoy, inicioSemana } from './fechas.ts'

const tarifa = (id: number, monto: number, extra: Partial<Tarifa> = {}): Tarifa => ({
  id, monto, actividad_id: 3, producto_id: null, presentacion_id: null, vigente_desde: '2026-01-01', ...extra,
})

describe('semana de pago', () => {
  it('va de lunes a domingo', () => {
    expect(inicioSemana('2026-11-23')).toBe('2026-11-23') // lunes
    expect(inicioSemana('2026-11-27')).toBe('2026-11-23') // viernes
    expect(inicioSemana('2026-11-29')).toBe('2026-11-23') // domingo
    expect(inicioSemana('2026-11-30')).toBe('2026-11-30')
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28') // cruza de año
  })

  it('toma la fecha de México aunque en UTC ya sea el día siguiente', () => {
    expect(hoy(new Date('2026-11-28T03:00:00Z'))).toBe('2026-11-27')
  })
})

describe('tarifa vigente', () => {
  const trabajo = { actividad_id: 3, producto_id: 2, presentacion_id: 2 }
  const tarifas = [
    tarifa(1, 1),
    tarifa(2, 1.5, { presentacion_id: 2 }),
    tarifa(3, 2, { presentacion_id: 2, producto_id: 2 }),
    tarifa(4, 3, { presentacion_id: 2, producto_id: 2, vigente_desde: '2026-12-01' }),
    tarifa(5, 9, { actividad_id: 1 }),
  ]

  it('prefiere la más específica', () => {
    expect(tarifaVigente(tarifas, trabajo, '2026-11-27')?.monto).toBe(2)
    expect(tarifaVigente(tarifas, { ...trabajo, producto_id: 1 }, '2026-11-27')?.monto).toBe(1.5)
    expect(tarifaVigente(tarifas, { ...trabajo, presentacion_id: 4 }, '2026-11-27')?.monto).toBe(1)
  })

  it('usa la nueva solo a partir de su vigencia', () => {
    expect(tarifaVigente(tarifas, trabajo, '2026-11-30')?.monto).toBe(2)
    expect(tarifaVigente(tarifas, trabajo, '2026-12-01')?.monto).toBe(3)
  })

  it('no inventa tarifa si no hay', () => {
    expect(tarifaVigente(tarifas, { ...trabajo, actividad_id: 4 }, '2026-11-27')).toBeUndefined()
  })
})

describe('pago semanal por destajo', () => {
  const registros = [
    registro({ id: 1, fecha: '2026-11-23', cantidad: 200, tarifa_aplicada: 1.8 }), // 360
    registro({ id: 2, fecha: '2026-11-23', cantidad: 100, tarifa_aplicada: 2.5 }), // 250
    registro({ id: 3, fecha: '2026-11-29', cantidad: 333, tarifa_aplicada: 0.8 }), // 266.40
    registro({ id: 4, fecha: '2026-11-24', cantidad: 999, anulado: true }),
    registro({ id: 5, fecha: '2026-11-22', cantidad: 500 }), // semana anterior
    registro({ id: 6, fecha: '2026-11-30', cantidad: 500 }), // semana siguiente
    registro({ id: 7, fecha: '2026-11-25', trabajador_id: 2, cantidad: 10, tarifa_aplicada: 12 }),
  ]
  const semana = pagoSemanal(registros, '2026-11-23')

  it('suma por trabajador y por día', () => {
    const ana = semana.find((p) => p.trabajador_id === 1)!
    expect(ana.porDia).toEqual([610, 0, 0, 0, 0, 0, 266.4])
    expect(ana.total).toBe(876.4)
    expect(semana.find((p) => p.trabajador_id === 2)!.total).toBe(120)
  })

  it('excluye anulados y otras semanas', () => {
    expect(semana.flatMap((p) => p.registros.map((r) => r.id)).sort()).toEqual([1, 2, 3, 7])
  })

  it('no arrastra errores de decimales', () => {
    const muchos = Array.from({ length: 10 }, (_, i) => registro({ id: i, cantidad: 1, tarifa_aplicada: 0.1 }))
    expect(totalPago(muchos)).toBe(1)
  })

  it('respeta la tarifa guardada en cada registro', () => {
    expect(totalPago([
      registro({ id: 1, cantidad: 100, tarifa_aplicada: 1 }),
      registro({ id: 2, cantidad: 100, tarifa_aplicada: 2 }),
    ])).toBe(300)
  })
})

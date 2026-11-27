import type { Datos, Id } from '../data/tipos.ts'
import { totalPago } from './destajo.ts'
import { porId, sumar } from './formato.ts'
import { balanceDeLote, inventarioDeLote, registrosDeEnvasado } from './inventario.ts'
import { kgHumedos, origenDeLote } from './trazabilidad.ts'

const dos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

const insumosDeLote = (datos: Datos, loteId: Id) =>
  datos.lote_insumos.filter((i) => i.lote_id === loteId && !i.anulado)

/**
 * Lo gastado en un lote. Lo que no tiene costo capturado no se suma y se
 * reporta en `faltantes`, para no mostrar una ganancia inflada sin avisar.
 */
export function costosDeLote(datos: Datos, loteId: Id) {
  const faltantes: string[] = []

  const origen = origenDeLote(datos, loteId)
  for (const o of origen) {
    if (o.entrada.costo_por_saco === null) faltantes.push(`Costo de la sal de ${o.entrada.folio}`)
  }
  const sal = dos(sumar(origen, (o) => o.sacos * (o.entrada.costo_por_saco ?? 0)))

  const ingredientesDelLote = datos.lote_ingredientes.filter((i) => i.lote_id === loteId)
  for (const i of ingredientesDelLote) {
    const nombre = porId(datos.ingredientes, i.ingrediente_id).nombre
    if (i.kg_comprado === null) faltantes.push(`Kilos comprados de ${nombre}`)
    else if (i.precio_kg === null) faltantes.push(`Precio de ${nombre}`)
  }
  const ingredientes = dos(sumar(ingredientesDelLote, (i) => (i.kg_comprado ?? 0) * (i.precio_kg ?? 0)))

  const insumos = dos(
    sumar(insumosDeLote(datos, loteId), (i) => (i.cantidad + i.cantidad_merma) * i.costo_unitario),
  )
  const destajo = totalPago(datos.registros_produccion.filter((r) => r.lote_id === loteId))

  return { sal, ingredientes, insumos, destajo, total: dos(sal + ingredientes + insumos + destajo), faltantes }
}

/**
 * Venta de un lote según dónde está cada bolsa. Las bolsas envasadas para un
 * pedido y aún sin tarima se valúan al precio de ese pedido; las que no tienen
 * pedido no se valúan.
 */
export function ventasDeLote(datos: Datos, loteId: Id) {
  const contenido = datos.tarima_contenido.filter((c) => c.lote_id === loteId)
  const precio = (lineaId: Id) => porId(datos.pedido_lineas, lineaId).precio_bolsa
  const enviadaEn = (tarimaId: Id) => porId(datos.tarimas, tarimaId).fecha_envio !== null

  const enviada = dos(sumar(contenido.filter((c) => enviadaEn(c.tarima_id)), (c) => c.bolsas * precio(c.pedido_linea_id)))
  const porEnviar = dos(sumar(contenido.filter((c) => !enviadaEn(c.tarima_id)), (c) => c.bolsas * precio(c.pedido_linea_id)))

  const envasado = registrosDeEnvasado(datos).filter((r) => r.lote_id === loteId)
  let enBodega = 0
  let bolsasSinPrecio = 0
  for (const inventario of inventarioDeLote(datos, loteId)) {
    let sueltas = inventario.sinTarima
    const lineas = datos.pedido_lineas.filter((l) => l.presentacion_id === inventario.presentacion.id)
    for (const linea of lineas) {
      const paraLinea = sumar(envasado.filter((r) => r.pedido_linea_id === linea.id), (r) => r.cantidad)
      const emplayadas = sumar(contenido.filter((c) => c.pedido_linea_id === linea.id), (c) => c.bolsas)
      const pendientes = Math.min(sueltas, Math.max(0, paraLinea - emplayadas))
      enBodega += pendientes * linea.precio_bolsa
      sueltas -= pendientes
    }
    bolsasSinPrecio += sueltas
  }

  return { enviada, porEnviar, enBodega: dos(enBodega), total: dos(enviada + porEnviar + enBodega), bolsasSinPrecio }
}

export interface Merma {
  concepto: string
  /** Cantidad perdida, en la unidad indicada. */
  cantidad: number
  unidad: string
  /** Porcentaje real y esperado, cuando aplica. */
  realPct: number | null
  esperadaPct: number | null
  /** Valor de lo perdido; `null` si falta el costo. */
  valor: number | null
  /** Parte del valor que excede lo esperado (todo, si no había merma prevista). */
  valorDeMas: number | null
}

/**
 * Todas las mermas de un lote. Su valor ya está dentro de los costos (se
 * compró), así que es informativo y no se resta otra vez de la ganancia.
 */
export function mermasDeLote(datos: Datos, loteId: Id): Merma[] {
  const lote = porId(datos.lotes, loteId)
  const mermas: Merma[] = []
  const costos = costosDeLote(datos, loteId)
  const salSinCosto = origenDeLote(datos, loteId).some((o) => o.entrada.costo_por_saco === null)
  const humedo = kgHumedos(datos, loteId)
  const valorSal = (kilos: number, base: number) => (salSinCosto || base <= 0 ? null : dos((kilos * costos.sal) / base))

  if (lote.peso_seco_kg !== null) {
    const esperadaPct = porId(datos.productos, lote.producto_id).merma_secado_esperada_pct
    const secoEsperado = humedo * (1 - esperadaPct / 100)
    const perdidos = humedo - lote.peso_seco_kg
    // La pérdida de secado es casi toda agua: solo cuesta lo que pase de lo esperado,
    // valuado al costo de cada kilo seco que se esperaba obtener.
    const deMas = valorSal(Math.max(0, secoEsperado - lote.peso_seco_kg), secoEsperado)
    mermas.push({
      concepto: 'Secado y limpieza', cantidad: dos(perdidos), unidad: 'kg',
      realPct: dos((perdidos / humedo) * 100), esperadaPct, valor: deMas, valorDeMas: deMas,
    })
  }

  for (const i of datos.lote_ingredientes.filter((i) => i.lote_id === loteId)) {
    if (i.kg_comprado === null || i.kg_limpio === null) continue
    const perdidos = i.kg_comprado - i.kg_limpio
    const deMas = Math.max(0, perdidos - i.kg_comprado * (i.merma_esperada_pct / 100))
    mermas.push({
      concepto: porId(datos.ingredientes, i.ingrediente_id).nombre, cantidad: dos(perdidos), unidad: 'kg',
      realPct: dos((perdidos / i.kg_comprado) * 100), esperadaPct: i.merma_esperada_pct,
      valor: i.precio_kg === null ? null : dos(perdidos * i.precio_kg),
      valorDeMas: i.precio_kg === null ? null : dos(deMas * i.precio_kg),
    })
  }

  for (const insumo of datos.insumos) {
    const usos = insumosDeLote(datos, loteId).filter((i) => i.insumo_id === insumo.id && i.cantidad_merma > 0)
    if (usos.length === 0) continue
    const perdidos = sumar(usos, (i) => i.cantidad_merma)
    const total = sumar(insumosDeLote(datos, loteId).filter((i) => i.insumo_id === insumo.id), (i) => i.cantidad + i.cantidad_merma)
    const valor = dos(sumar(usos, (i) => i.cantidad_merma * i.costo_unitario))
    mermas.push({
      concepto: insumo.nombre, cantidad: dos(perdidos), unidad: insumo.unidad,
      realPct: dos((perdidos / total) * 100), esperadaPct: null, valor, valorDeMas: valor,
    })
  }

  const seco = lote.peso_seco_kg ?? 0
  for (const m of datos.mermas_sal.filter((m) => m.lote_id === loteId && !m.anulado)) {
    const valor = valorSal(m.kg, seco)
    mermas.push({
      concepto: `Sal: ${m.motivo}`, cantidad: m.kg, unidad: 'kg',
      realPct: seco ? dos((m.kg / seco) * 100) : null, esperadaPct: null, valor, valorDeMas: valor,
    })
  }

  // Al cerrar el lote, lo que quedó sin envasar y sin explicación también es merma.
  if (lote.estado === 'cerrado') {
    const balance = balanceDeLote(datos, loteId)
    if (balance.porEnvasar > 0.005) {
      const valor = valorSal(balance.porEnvasar, seco)
      mermas.push({
        concepto: 'Sin envasar al cerrar (sin explicar)', cantidad: dos(balance.porEnvasar), unidad: 'kg',
        realPct: balance.utiles ? dos((balance.porEnvasar / balance.utiles) * 100) : null,
        esperadaPct: null, valor, valorDeMas: valor,
      })
    }
  }

  return mermas
}

/** Ganancia estimada: venta de lo ya envasado con precio menos lo gastado. */
export function rentabilidadDeLote(datos: Datos, loteId: Id) {
  const costos = costosDeLote(datos, loteId)
  const ventas = ventasDeLote(datos, loteId)
  const mermas = mermasDeLote(datos, loteId)
  const ganancia = dos(ventas.total - costos.total)
  return {
    costos,
    ventas,
    mermas,
    ganancia,
    margenPct: ventas.total > 0 ? dos((ganancia / ventas.total) * 100) : null,
    valorMerma: dos(sumar(mermas, (m) => m.valor ?? 0)),
    valorMermaDeMas: dos(sumar(mermas, (m) => m.valorDeMas ?? 0)),
    /** Falso mientras el lote siga abierto o falten costos: la cifra puede cambiar. */
    definitiva: porId(datos.lotes, loteId).estado === 'cerrado' && costos.faltantes.length === 0,
  }
}

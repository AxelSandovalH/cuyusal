import { supabase } from './supabase.ts'
import type { Datos } from './tipos.ts'

// Columnas por las que se ordena cada tabla (necesario para paginar bien).
const tablas: Record<keyof Datos, string[]> = {
  trabajadores: ['id'], productos: ['id'], presentaciones: ['gramos'], actividades: ['id'], tarifas: ['id'],
  clientes: ['id'], pedidos: ['id'], pedido_lineas: ['id'], entradas_sal: ['id'], lotes: ['id'],
  lote_entradas: ['lote_id', 'entrada_id'], ingredientes: ['id'], recetas: ['id'],
  receta_ingredientes: ['receta_id', 'ingrediente_id'], lote_ingredientes: ['lote_id', 'ingrediente_id'],
  registros_produccion: ['id'], tarimas: ['id'], tarima_contenido: ['tarima_id', 'lote_id', 'pedido_linea_id'],
  insumos: ['id'], lote_insumos: ['id'], mermas_sal: ['id'],
  catalogo_publico: ['producto_id', 'presentacion_id'], solicitudes: ['id'],
  solicitud_lineas: ['solicitud_id', 'producto_id', 'presentacion_id'],
}

const PAGINA = 1000

async function leerTabla(tabla: string, orden: string[]) {
  const filas: unknown[] = []
  for (let desde = 0; ; desde += PAGINA) {
    let consulta = supabase.from(tabla).select('*')
    for (const columna of orden) consulta = consulta.order(columna)
    const { data, error } = await consulta.range(desde, desde + PAGINA - 1)
    if (error) throw new Error(`No se pudo leer ${tabla}: ${error.message}`)
    filas.push(...data)
    if (data.length < PAGINA) return filas
  }
}

/** Es un prototipo con pocos datos: se carga todo y se calcula en pantalla. */
export async function cargarDatos(): Promise<Datos> {
  const entradas = await Promise.all(
    Object.entries(tablas).map(async ([tabla, orden]) => [tabla, await leerTabla(tabla, orden)] as const),
  )
  return Object.fromEntries(entradas) as unknown as Datos
}

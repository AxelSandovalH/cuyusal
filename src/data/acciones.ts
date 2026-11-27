// Todas las escrituras a la base. Cada función lanza un error en español.
import { supabase } from './supabase.ts'
import type { Entrada, Fecha, Id, Lote, LoteInsumo, MermaSal, ProductoEnLinea, Registro, Tarifa } from './tipos.ts'

async function revisar(respuesta: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await respuesta
  if (error) throw new Error(error.message)
}

export const guardarRegistro = (r: Omit<Registro, 'id' | 'anulado' | 'creado_en'>) =>
  revisar(supabase.from('registros_produccion').insert(r))

export const anularRegistro = (id: Id) =>
  revisar(supabase.from('registros_produccion').update({ anulado: true }).eq('id', id))

export const corregirCantidad = (id: Id, cantidad: number) =>
  revisar(supabase.from('registros_produccion').update({ cantidad }).eq('id', id))

/** Guarda la tarifa a partir de su vigencia; las anteriores se conservan. */
export const guardarTarifa = (t: Omit<Tarifa, 'id'>) =>
  revisar(
    supabase.from('tarifas').upsert(t, { onConflict: 'actividad_id,producto_id,presentacion_id,vigente_desde' }),
  )

export const guardarEntrada = (e: Omit<Entrada, 'id' | 'folio'>) =>
  revisar(supabase.from('entradas_sal').insert(e))

export const crearLote = (producto: Id, fecha: Fecha, entradas: { entrada_id: Id; sacos: number }[]) =>
  revisar(supabase.rpc('crear_lote', { p_producto: producto, p_fecha: fecha, p_entradas: entradas }))

export const registrarPesoSeco = (
  lote: Id,
  kg: number,
  fecha: Fecha,
  ingredientes: { ingrediente_id: Id; kg_requerido: number; merma_esperada_pct: number }[],
) =>
  revisar(
    supabase.rpc('registrar_peso_seco', { p_lote: lote, p_kg: kg, p_fecha: fecha, p_ingredientes: ingredientes }),
  )

export const medirIngrediente = (
  lote: Id,
  ingrediente: Id,
  medidas: { kg_comprado: number; kg_limpio: number | null; precio_kg: number | null },
) =>
  revisar(supabase.from('lote_ingredientes').update(medidas).eq('lote_id', lote).eq('ingrediente_id', ingrediente))

export const guardarCostoEntrada = (entrada: Id, costo_por_saco: number) =>
  revisar(supabase.from('entradas_sal').update({ costo_por_saco }).eq('id', entrada))

export const agregarInsumo = (i: Omit<LoteInsumo, 'id' | 'anulado'>) => revisar(supabase.from('lote_insumos').insert(i))

export const anularInsumo = (id: Id) => revisar(supabase.from('lote_insumos').update({ anulado: true }).eq('id', id))

export const agregarMermaSal = (m: Omit<MermaSal, 'id' | 'anulado'>) => revisar(supabase.from('mermas_sal').insert(m))

export const anularMermaSal = (id: Id) => revisar(supabase.from('mermas_sal').update({ anulado: true }).eq('id', id))

export const cambiarEstadoLote = (lote: Id, estado: Lote['estado']) =>
  revisar(supabase.from('lotes').update({ estado }).eq('id', lote))

export const guardarReceta = (
  receta: Id,
  ingredientes: { ingrediente_id: Id; kg_por_kg_sal: number; merma_esperada_pct: number }[],
) => revisar(supabase.rpc('guardar_receta', { p_receta: receta, p_ingredientes: ingredientes }))

export const crearPedido = (
  cliente: Id,
  tipo: 'venta' | 'maquila',
  fecha: Fecha,
  compromiso: Fecha,
  lineas: { producto_id: Id; presentacion_id: Id; bolsas: number; precio_bolsa: number }[],
) =>
  revisar(
    supabase.rpc('crear_pedido', {
      p_cliente: cliente, p_tipo: tipo, p_fecha: fecha, p_compromiso: compromiso, p_lineas: lineas,
    }),
  )

export const crearTarima = (
  pedido: Id,
  fecha: Fecha,
  contenido: { lote_id: Id; pedido_linea_id: Id; bolsas: number }[],
) => revisar(supabase.rpc('crear_tarima', { p_pedido: pedido, p_fecha: fecha, p_contenido: contenido }))

export const enviarTarima = (tarima: Id, fecha: Fecha) =>
  revisar(supabase.from('tarimas').update({ fecha_envio: fecha }).eq('id', tarima))

export const guardarProductoEnLinea = (p: ProductoEnLinea) =>
  revisar(supabase.from('catalogo_publico').upsert(p, { onConflict: 'producto_id,presentacion_id' }))

export const aceptarSolicitud = (solicitud: Id, cliente: Id | null, compromiso: Fecha) =>
  revisar(supabase.rpc('aceptar_solicitud', { p_solicitud: solicitud, p_cliente: cliente, p_compromiso: compromiso }))

export const rechazarSolicitud = (solicitud: Id) =>
  revisar(supabase.from('solicitudes').update({ estado: 'rechazada' }).eq('id', solicitud).eq('estado', 'nueva'))

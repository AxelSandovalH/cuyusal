// Filas tal como están en la base (ver supabase/migrations).

export type Id = number
/** Fecha local en formato AAAA-MM-DD. */
export type Fecha = string

export interface Trabajador { id: Id; nombre: string; activo: boolean }
export interface Producto {
  id: Id
  nombre: string
  tipo: 'grano' | 'flor' | 'sabor'
  merma_secado_esperada_pct: number
}
export interface Presentacion { id: Id; nombre: string; gramos: number }
export interface Actividad {
  id: Id
  nombre: string
  unidad: 'saco' | 'kg' | 'bolsa' | 'tarima'
  suma_inventario: boolean
}
export interface Tarifa {
  id: Id
  actividad_id: Id
  producto_id: Id | null
  presentacion_id: Id | null
  monto: number
  vigente_desde: Fecha
}
export interface Cliente { id: Id; nombre: string; tipo: 'industrial' | 'comercial' }
export interface Pedido {
  id: Id
  folio: string
  cliente_id: Id
  tipo: 'venta' | 'maquila'
  fecha: Fecha
  fecha_compromiso: Fecha
}
export interface PedidoLinea {
  id: Id
  pedido_id: Id
  producto_id: Id
  presentacion_id: Id
  bolsas: number
  precio_bolsa: number
}
export interface Entrada {
  id: Id
  folio: string
  fecha: Fecha
  origen: 'compra' | 'propia'
  proveedor: string | null
  tipo_sal: 'grano' | 'flor'
  sacos: number
  kg_por_saco: number
  /** `null` = costo sin capturar. */
  costo_por_saco: number | null
}
export interface Lote {
  id: Id
  folio: string
  producto_id: Id
  estado: 'secado' | 'envasado' | 'cerrado'
  fecha_inicio: Fecha
  peso_seco_kg: number | null
  fecha_pesaje: Fecha | null
}
export interface LoteEntrada { lote_id: Id; entrada_id: Id; sacos: number }
export interface Ingrediente { id: Id; nombre: string }
export interface Receta { id: Id; producto_id: Id; nombre: string }
export interface RecetaIngrediente {
  receta_id: Id
  ingrediente_id: Id
  kg_por_kg_sal: number
  merma_esperada_pct: number
}
export interface LoteIngrediente {
  lote_id: Id
  ingrediente_id: Id
  kg_requerido: number
  merma_esperada_pct: number
  kg_comprado: number | null
  kg_limpio: number | null
  precio_kg: number | null
}
export interface Insumo { id: Id; nombre: string; unidad: string; costo_unitario: number }
export interface LoteInsumo {
  id: Id
  lote_id: Id
  insumo_id: Id
  fecha: Fecha
  cantidad: number
  cantidad_merma: number
  costo_unitario: number
  nota: string | null
  anulado: boolean
}
export interface MermaSal { id: Id; lote_id: Id; fecha: Fecha; kg: number; motivo: string; anulado: boolean }
export interface ProductoEnLinea { producto_id: Id; presentacion_id: Id; precio_bolsa: number; visible: boolean }
export interface Solicitud {
  id: Id
  folio: string
  creado_en: string
  nombre: string
  empresa: string | null
  telefono: string
  correo: string | null
  ciudad: string
  notas: string | null
  estado: 'nueva' | 'aceptada' | 'rechazada'
  pedido_id: Id | null
}
export interface SolicitudLinea {
  solicitud_id: Id
  producto_id: Id
  presentacion_id: Id
  bolsas: number
  precio_bolsa: number
}
export interface Registro {
  id: Id
  fecha: Fecha
  trabajador_id: Id
  actividad_id: Id
  lote_id: Id
  presentacion_id: Id | null
  pedido_linea_id: Id | null
  cantidad: number
  tarifa_aplicada: number
  anulado: boolean
  creado_en: string
}
export interface Tarima {
  id: Id
  folio: string
  pedido_id: Id
  fecha_emplaye: Fecha
  fecha_envio: Fecha | null
}
export interface TarimaContenido {
  tarima_id: Id
  lote_id: Id
  pedido_linea_id: Id
  bolsas: number
}

export interface Datos {
  trabajadores: Trabajador[]
  productos: Producto[]
  presentaciones: Presentacion[]
  actividades: Actividad[]
  tarifas: Tarifa[]
  clientes: Cliente[]
  pedidos: Pedido[]
  pedido_lineas: PedidoLinea[]
  entradas_sal: Entrada[]
  lotes: Lote[]
  lote_entradas: LoteEntrada[]
  ingredientes: Ingrediente[]
  recetas: Receta[]
  receta_ingredientes: RecetaIngrediente[]
  lote_ingredientes: LoteIngrediente[]
  registros_produccion: Registro[]
  tarimas: Tarima[]
  tarima_contenido: TarimaContenido[]
  insumos: Insumo[]
  lote_insumos: LoteInsumo[]
  mermas_sal: MermaSal[]
  catalogo_publico: ProductoEnLinea[]
  solicitudes: Solicitud[]
  solicitud_lineas: SolicitudLinea[]
}

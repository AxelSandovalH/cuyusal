// Datos mínimos para las pruebas, con números fáciles de verificar a mano.
import type { Datos, Registro } from '../data/tipos.ts'

export const registro = (r: Partial<Registro> & { id: number }): Registro => ({
  fecha: '2026-11-23', trabajador_id: 1, actividad_id: 3, lote_id: 1, presentacion_id: 3,
  pedido_linea_id: null, cantidad: 100, tarifa_aplicada: 1.8, anulado: false,
  creado_en: '2026-11-23T12:00:00Z', ...r,
})

export const datosDePrueba = (): Datos => ({
  trabajadores: [{ id: 1, nombre: 'Ana', activo: true }, { id: 2, nombre: 'Beto', activo: true }],
  productos: [{ id: 1, nombre: 'Sal de mar en grano', tipo: 'grano', merma_secado_esperada_pct: 8 }],
  presentaciones: [{ id: 3, nombre: '500 g', gramos: 500 }, { id: 4, nombre: '1 kg', gramos: 1000 }],
  actividades: [
    { id: 2, nombre: 'Limpieza', unidad: 'kg', suma_inventario: false },
    { id: 3, nombre: 'Envasado', unidad: 'bolsa', suma_inventario: true },
  ],
  tarifas: [],
  clientes: [{ id: 1, nombre: 'Industrial', tipo: 'industrial' }, { id: 2, nombre: 'Tienda', tipo: 'comercial' }],
  pedidos: [
    { id: 1, folio: 'PED-001', cliente_id: 1, tipo: 'maquila', fecha: '2026-11-10', fecha_compromiso: '2026-11-25' },
    { id: 2, folio: 'PED-002', cliente_id: 2, tipo: 'venta', fecha: '2026-11-12', fecha_compromiso: '2026-11-30' },
  ],
  pedido_lineas: [
    { id: 1, pedido_id: 1, producto_id: 1, presentacion_id: 4, bolsas: 600, precio_bolsa: 10 },
    { id: 2, pedido_id: 2, producto_id: 1, presentacion_id: 3, bolsas: 200, precio_bolsa: 12 },
  ],
  entradas_sal: [
    { id: 1, folio: 'ENT-001', fecha: '2026-11-01', origen: 'compra', proveedor: 'A', tipo_sal: 'grano', sacos: 20, kg_por_saco: 50, costo_por_saco: 100 },
    { id: 2, folio: 'ENT-002', fecha: '2026-11-02', origen: 'propia', proveedor: null, tipo_sal: 'grano', sacos: 10, kg_por_saco: 50, costo_por_saco: 80 },
  ],
  // El lote 1 mezcla dos entradas: 12 + 8 sacos = 1,000 kg húmedos.
  lotes: [{ id: 1, folio: 'LOT-001', producto_id: 1, estado: 'envasado', fecha_inicio: '2026-11-03', peso_seco_kg: 900, fecha_pesaje: '2026-11-08' }],
  lote_entradas: [{ lote_id: 1, entrada_id: 1, sacos: 12 }, { lote_id: 1, entrada_id: 2, sacos: 8 }],
  ingredientes: [], recetas: [], receta_ingredientes: [], lote_ingredientes: [],
  registros_produccion: [
    registro({ id: 1, presentacion_id: 4, pedido_linea_id: 1, cantidad: 600, tarifa_aplicada: 2.5 }),
    registro({ id: 2, trabajador_id: 2, presentacion_id: 3, pedido_linea_id: 2, cantidad: 200, fecha: '2026-11-24' }),
    registro({ id: 3, presentacion_id: 4, pedido_linea_id: 1, cantidad: 50, anulado: true }),
    registro({ id: 4, actividad_id: 2, presentacion_id: null, cantidad: 300, tarifa_aplicada: 0.8 }),
  ],
  tarimas: [
    { id: 1, folio: 'TAR-001', pedido_id: 1, fecha_emplaye: '2026-11-24', fecha_envio: '2026-11-25' },
    { id: 2, folio: 'TAR-002', pedido_id: 2, fecha_emplaye: '2026-11-25', fecha_envio: null },
  ],
  tarima_contenido: [
    { tarima_id: 1, lote_id: 1, pedido_linea_id: 1, bolsas: 600 },
    { tarima_id: 2, lote_id: 1, pedido_linea_id: 2, bolsas: 150 },
  ],
  insumos: [{ id: 1, nombre: 'Bolsa', unidad: 'pieza', costo_unitario: 1 }],
  lote_insumos: [], mermas_sal: [],
  catalogo_publico: [], solicitudes: [], solicitud_lineas: [],
})

import type { Pedido } from '../../data/tipos.ts'

/**
 * Pedidos (venta) y Maquila son módulos separados que comparten pantallas.
 * Aquí están sus rutas y textos.
 */
export const modulos = {
  venta: {
    ruta: '/pedidos',
    titulo: 'Pedidos',
    descripcion: 'Ventas de producto Cuyusal. Elige un cliente para ver sus pedidos, su estado y su historial.',
    uno: 'pedido',
    varios: 'pedidos',
    nuevo: '+ Nuevo pedido',
  },
  maquila: {
    ruta: '/maquila',
    titulo: 'Maquila',
    descripcion: 'Envasado para terceros. Elige un cliente para ver sus órdenes, el conteo de bolsas y su historial.',
    uno: 'orden',
    varios: 'órdenes',
    nuevo: '+ Nueva orden',
  },
} satisfies Record<Pedido['tipo'], object>

export const rutaDePedido = (p: Pick<Pedido, 'id' | 'tipo'>) => `${modulos[p.tipo].ruta}/${p.id}`

export const rutaDeCliente = (clienteId: number, tipo: Pedido['tipo']) =>
  `${modulos[tipo].ruta}/clientes/${clienteId}`

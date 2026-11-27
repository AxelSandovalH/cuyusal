import type { Lote } from '../data/tipos.ts'
import type { EstadoPedido } from '../domain/pedidos.ts'
import { Etiqueta } from './ui.tsx'

const lotes: Record<Lote['estado'], [string, 'sol' | 'mar' | 'gris']> = {
  secado: ['En secado', 'sol'],
  envasado: ['En envasado', 'mar'],
  cerrado: ['Cerrado', 'gris'],
}

export function EstadoLote({ estado }: { estado: Lote['estado'] }) {
  const [texto, tono] = lotes[estado]
  return <Etiqueta tono={tono}>{texto}</Etiqueta>
}

const pedidos: Record<EstadoPedido, 'gris' | 'mar' | 'verde' | 'sol'> = {
  Pendiente: 'gris',
  'En producción': 'mar',
  'Listo para enviar': 'sol',
  'Entrega parcial': 'sol',
  Entregado: 'verde',
}

export function EstadoDePedido({ estado }: { estado: EstadoPedido }) {
  return <Etiqueta tono={pedidos[estado]}>{estado}</Etiqueta>
}

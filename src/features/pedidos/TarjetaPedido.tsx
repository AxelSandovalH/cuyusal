import { Link } from 'react-router'
import { EstadoDePedido } from '../../components/EtiquetaEstado.tsx'
import { Avance, Etiqueta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { kg, numero, pesos, porId, sumar } from '../../domain/formato.ts'
import type { historialDeCliente } from '../../domain/reportes.ts'
import { rutaDePedido } from './modulos.ts'

type PedidoDeHistorial = ReturnType<typeof historialDeCliente>['pedidos'][number]

export function TarjetaPedido({ datosPedido }: { datosPedido: PedidoDeHistorial }) {
  const { datos } = useDatos()
  const { pedido, estado, lineas, bolsas } = datosPedido
  const atrasado = estado !== 'Entregado' && pedido.fecha_compromiso < hoy()

  return (
    <li>
      <Link
        to={rutaDePedido(pedido)}
        className="flex h-full flex-col gap-3 rounded-2xl border border-sal-200 bg-white p-4 transition hover:border-mar-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-mar-700"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{pedido.folio}</h3>
          <span className="flex gap-1">
            {atrasado && <Etiqueta tono="sol">Atrasado</Etiqueta>}
            <EstadoDePedido estado={estado} />
          </span>
        </div>
        <p className="text-xs text-piedra-500">
          {pedido.tipo === 'maquila' ? 'Orden' : 'Pedido'} del {fechaCorta(pedido.fecha)} · entrega {fechaCorta(pedido.fecha_compromiso)}
        </p>
        <ul className="text-sm">
          {lineas.map((l) => (
            <li key={l.linea.id}>
              {numero(l.linea.bolsas)} × {porId(datos.productos, l.linea.producto_id).nombre} {porId(datos.presentaciones, l.linea.presentacion_id).nombre}
            </li>
          ))}
        </ul>
        <div className="mt-auto space-y-2">
          {([['Envasado', sumar(lineas, (l) => l.envasadas)], ['Enviado', sumar(lineas, (l) => l.enviadas)]] as const).map(([nombre, valor]) => (
            <div key={nombre}>
              <p className="flex justify-between text-xs text-piedra-500">
                <span>{nombre}</span><span className="tabular-nums">{numero(valor)} de {numero(bolsas)}</span>
              </p>
              <Avance valor={valor} total={bolsas} />
            </div>
          ))}
          <p className="flex justify-between border-t border-sal-200 pt-2 text-sm font-semibold tabular-nums">
            <span>{kg(datosPedido.kg)}</span><span>{pesos(datosPedido.importe)}</span>
          </p>
        </div>
      </Link>
    </li>
  )
}

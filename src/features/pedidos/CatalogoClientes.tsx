import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Avance, claseCampo, Etiqueta, Pagina } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Pedido } from '../../data/tipos.ts'
import { coincide, resumenDeClientes } from '../../domain/clientes.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { kg, numero, pesos } from '../../domain/formato.ts'
import { modulos, rutaDeCliente } from './modulos.ts'

function Dato({ nombre, valor, detalle }: { nombre: string; valor: ReactNode; detalle?: string }) {
  return (
    <div>
      <dt className="text-xs text-piedra-500">{nombre}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{valor}</dd>
      {detalle && <dd className="text-xs text-piedra-500">{detalle}</dd>}
    </div>
  )
}

/** Catálogo de clientes: la entrada a Pedidos y a Maquila. */
export function CatalogoClientes({ tipo }: { tipo: Pedido['tipo'] }) {
  const m = modulos[tipo]
  const { datos } = useDatos()
  const [busqueda, setBusqueda] = useState('')
  const clientes = resumenDeClientes(datos, hoy(), tipo).filter((r) => coincide(r.textoBusqueda, busqueda))

  return (
    <Pagina titulo={m.titulo} descripcion={m.descripcion}>
      <input
        type="search"
        aria-label="Buscar cliente"
        placeholder="Buscar por cliente, folio o producto…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className={`${claseCampo} min-h-12 text-base`}
      />
      {clientes.length === 0 && (
        <p className="rounded-2xl border border-sal-200 bg-white p-6 text-center text-piedra-500">
          Ningún cliente coincide con “{busqueda}”.
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {clientes.map((r) => (
          <li key={r.cliente.id}>
            <Link
              to={rutaDeCliente(r.cliente.id, tipo)}
              className="flex h-full flex-col gap-4 rounded-2xl border border-sal-200 bg-white p-5 transition hover:border-mar-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-mar-700"
            >
              <div className="flex items-start gap-3">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mar-700 font-bold text-white">
                  {r.cliente.nombre.split(' ').filter((p) => p.length > 3).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight font-bold">{r.cliente.nombre}</h2>
                  <p className="text-xs text-piedra-500">{r.cliente.tipo === 'industrial' ? 'Industrial' : 'Comercial'} · {r.pedidos} {r.pedidos === 1 ? m.uno : m.varios}</p>
                </div>
              </div>

              {r.pedidos === 0 ? (
                <p className="mt-auto text-sm text-piedra-500">Sin {m.varios} todavía.</p>
              ) : (
                <>
                  <dl className="grid grid-cols-2 gap-3">
                    <Dato nombre={tipo === 'venta' ? 'Pedidos abiertos' : 'Órdenes abiertas'} valor={r.abiertos} />
                    {tipo === 'venta' ? (
                      <Dato nombre="Importe histórico" valor={pesos(r.importe).replace(/\.00$/, '')} detalle={kg(r.kg)} />
                    ) : (
                      <Dato nombre="Bolsas maquiladas" valor={numero(r.bolsasEnvasadas)} detalle={`${numero(r.bolsasPorEnviar)} por enviar`} />
                    )}
                  </dl>

                  <div className="mt-auto space-y-2">
                    {r.abiertos > 0 ? (
                      <>
                        <Avance valor={r.bolsasAbiertas - r.bolsasPorEnvasar} total={r.bolsasAbiertas} />
                        <p className="text-xs text-piedra-500">
                          {r.bolsasPorEnvasar > 0 ? `Faltan ${numero(r.bolsasPorEnvasar)} bolsas por envasar` : 'Todo envasado'}
                        </p>
                        <p className="flex flex-wrap items-center gap-2 text-sm">
                          Próxima entrega: <strong>{fechaCorta(r.proximaEntrega!)}</strong>
                          {r.atrasados > 0 && <Etiqueta tono="sol">{r.atrasados} {r.atrasados === 1 ? 'con atraso' : 'con atrasos'}</Etiqueta>}
                        </p>
                      </>
                    ) : (
                      <p><Etiqueta tono="verde">Sin pendientes</Etiqueta></p>
                    )}
                  </div>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Pagina>
  )
}

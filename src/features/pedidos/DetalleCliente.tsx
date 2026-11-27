import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Boton, Cifra, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Pedido } from '../../data/tipos.ts'
import { fechaCorta, mesAnio } from '../../domain/fechas.ts'
import { kg, numero, pesos, porId, sumar } from '../../domain/formato.ts'
import { conteoPorCliente } from '../../domain/pedidos.ts'
import { historialDeCliente } from '../../domain/reportes.ts'
import { origenDeCliente } from '../../domain/trazabilidad.ts'
import { modulos, rutaDeCliente } from './modulos.ts'
import { NuevoPedido } from './NuevoPedido.tsx'
import { TarjetaPedido } from './TarjetaPedido.tsx'

function Cliente({ clienteId, tipo }: { clienteId: number; tipo: Pedido['tipo'] }) {
  const m = modulos[tipo]
  const otro = tipo === 'venta' ? 'maquila' : 'venta'
  const { datos } = useDatos()
  const [nuevo, setNuevo] = useState(false)
  const cliente = porId(datos.clientes, clienteId)
  const h = historialDeCliente(datos, cliente.id, tipo)
  const tieneDelOtro = datos.pedidos.some((p) => p.cliente_id === cliente.id && p.tipo === otro)
  const enCurso = h.pedidos
    .filter((p) => p.estado !== 'Entregado')
    .sort((a, b) => a.pedido.fecha_compromiso.localeCompare(b.pedido.fecha_compromiso))
  const entregados = h.pedidos.filter((p) => p.estado === 'Entregado')
  const conteo = tipo === 'maquila' ? conteoPorCliente(datos, 'maquila').filter((f) => f.cliente_id === cliente.id) : []
  const recibido = origenDeCliente(datos, cliente.id, tipo).sort((a, b) => b.tarima.id - a.tarima.id)
  const meses = [...new Set(h.pedidos.map((p) => p.pedido.fecha.slice(0, 7)))]

  return (
    <>
      <Link to={m.ruta} className="text-sm font-semibold text-mar-700 underline">← {m.titulo}: todos los clientes</Link>
      <Pagina
        titulo={cliente.nombre}
        descripcion={`${m.titulo} · ${cliente.tipo === 'industrial' ? 'cliente industrial' : 'cliente comercial'} · importes de ejemplo, sin impuestos`}
        acciones={
          <div className="flex flex-wrap items-center gap-3">
            {tieneDelOtro && (
              <Link to={rutaDeCliente(cliente.id, otro)} className="text-sm font-semibold text-mar-700 underline">Ver en {modulos[otro].titulo} →</Link>
            )}
            <Boton onClick={() => setNuevo(!nuevo)} aria-expanded={nuevo}>{nuevo ? 'Cancelar' : m.nuevo}</Boton>
          </div>
        }
      >
        {nuevo && <Tarjeta titulo={m.nuevo.replace('+ ', '')}><NuevoPedido clienteId={cliente.id} tipo={tipo} alCrear={() => setNuevo(false)} /></Tarjeta>}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Cifra etiqueta={tipo === 'venta' ? 'Pedidos' : 'Órdenes'} valor={h.pedidos.length} detalle={`${enCurso.length} en curso`} />
          <Cifra etiqueta="Bolsas pedidas" valor={numero(h.bolsas)} detalle={kg(h.kg)} />
          <Cifra etiqueta="Importe pedido" valor={pesos(h.importe)} />
          <Cifra etiqueta="Importe ya enviado" valor={pesos(h.importeEnviado)} />
        </div>

        {[{ titulo: 'En curso', lista: enCurso, vacio: `No hay ${m.varios} en curso.` }, { titulo: 'Historial', lista: entregados, vacio: 'Todavía no hay entregas completas.' }].map((g) => (
          <section key={g.titulo} className="space-y-3">
            <h2 className="text-xl font-bold">{g.titulo} <span className="text-piedra-500">({g.lista.length})</span></h2>
            {g.lista.length === 0 ? <p className="text-sm text-piedra-500">{g.vacio}</p> : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {g.lista.map((p) => <TarjetaPedido key={p.pedido.id} datosPedido={p} />)}
              </ul>
            )}
          </section>
        ))}

        {conteo.length > 0 && (
          <Tarjeta titulo="Conteo de maquila">
            <Tabla columnas={['Producto', 'Tamaño', 'Pedidas', 'Maquiladas', 'Enviadas', 'Por enviar']}>
              {conteo.map((f) => (
                <tr key={`${f.producto_id}-${f.presentacion_id}`}>
                  <td>{porId(datos.productos, f.producto_id).nombre}</td>
                  <td className="font-semibold">{porId(datos.presentaciones, f.presentacion_id).nombre}</td>
                  <td className="tabular-nums">{numero(f.pedidas)}</td>
                  <td className="tabular-nums">{numero(f.envasadas)}</td>
                  <td className="tabular-nums">{numero(f.enviadas)}</td>
                  <td className="tabular-nums">{numero(f.pedidas - f.enviadas)}</td>
                </tr>
              ))}
            </Tabla>
          </Tarjeta>
        )}

        {h.pedidos.length > 0 && (
          <>
            <Tarjeta titulo="Por mes">
              <Tabla columnas={['Mes del pedido', 'Pedidos', 'Bolsas', 'Peso', 'Importe']}>
                {meses.map((m) => {
                  const del = h.pedidos.filter((p) => p.pedido.fecha.startsWith(m))
                  return (
                    <tr key={m}>
                      <td className="font-semibold first-letter:uppercase">{mesAnio(`${m}-01`)}</td>
                      <td>{del.length}</td>
                      <td className="tabular-nums">{numero(sumar(del, (p) => p.bolsas))}</td>
                      <td className="tabular-nums">{kg(sumar(del, (p) => p.kg))}</td>
                      <td className="tabular-nums">{pesos(sumar(del, (p) => p.importe))}</td>
                    </tr>
                  )
                })}
              </Tabla>
            </Tarjeta>
            <Tarjeta titulo="De dónde vino lo que recibió">
              <Tabla columnas={['Tarima', 'Pedido', 'Bolsas', 'Lote', 'Entradas de sal', 'Envío']}>
                {recibido.map((r) => (
                  <tr key={`${r.tarima.id}-${r.lote.id}-${r.bolsas}`}>
                    <td className="font-semibold">{r.tarima.folio}</td>
                    <td>{r.pedido.folio}</td>
                    <td className="tabular-nums">{numero(r.bolsas)}</td>
                    <td><Link className="text-mar-700 underline" to={`/lotes/${r.lote.id}`}>{r.lote.folio}</Link></td>
                    <td>{r.entradas.map((e) => e.folio).join(', ')}</td>
                    <td>{r.tarima.fecha_envio ? fechaCorta(r.tarima.fecha_envio) : 'En bodega'}</td>
                  </tr>
                ))}
              </Tabla>
            </Tarjeta>
          </>
        )}
      </Pagina>
    </>
  )
}

export function DetalleCliente({ tipo }: { tipo: Pedido['tipo'] }) {
  const { datos } = useDatos()
  const id = Number(useParams().id)
  if (!datos.clientes.some((c) => c.id === id)) {
    return <p>Ese cliente no existe. <Link className="underline" to={modulos[tipo].ruta}>Ver clientes</Link></p>
  }
  // La llave reinicia el formulario al cambiar de cliente o de módulo.
  return <div className="space-y-3"><Cliente key={`${tipo}-${id}`} clienteId={id} tipo={tipo} /></div>
}

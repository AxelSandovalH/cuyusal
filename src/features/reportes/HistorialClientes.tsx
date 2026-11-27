import { Link, NavLink, useParams } from 'react-router'
import { EstadoDePedido } from '../../components/EtiquetaEstado.tsx'
import { Cifra, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { fechaCorta, mesAnio } from '../../domain/fechas.ts'
import { kg, numero, pesos, porId, sumar } from '../../domain/formato.ts'
import { historialDeCliente } from '../../domain/reportes.ts'
import { origenDeCliente } from '../../domain/trazabilidad.ts'

export function HistorialClientes() {
  const { datos } = useDatos()
  const id = Number(useParams().id ?? datos.clientes[0].id)
  const cliente = datos.clientes.find((c) => c.id === id) ?? datos.clientes[0]
  const h = historialDeCliente(datos, cliente.id)
  const recibido = origenDeCliente(datos, cliente.id).sort((a, b) => b.tarima.id - a.tarima.id)
  const meses = [...new Set(h.pedidos.map((p) => p.pedido.fecha.slice(0, 7)))]

  return (
    <Pagina titulo="Historial por cliente" descripcion="Importes de ejemplo, sin impuestos. La facturación queda para la fase 2.">
      <nav className="flex flex-wrap gap-2" aria-label="Clientes">
        {datos.clientes.map((c) => (
          <NavLink key={c.id} to={`/clientes/${c.id}`} className={`rounded-xl px-4 py-2 text-sm font-semibold ${c.id === cliente.id ? 'bg-mar-700 text-white' : 'border border-sal-300 bg-white'}`}>
            {c.nombre}
          </NavLink>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Pedidos" valor={h.pedidos.length} />
        <Cifra etiqueta="Bolsas pedidas" valor={numero(h.bolsas)} detalle={kg(h.kg)} />
        <Cifra etiqueta="Importe pedido" valor={pesos(h.importe)} />
        <Cifra etiqueta="Importe ya enviado" valor={pesos(h.importeEnviado)} />
      </div>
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
      <Tarjeta titulo="Pedidos">
        <Tabla columnas={['Pedido', 'Fecha', 'Productos', 'Estado', 'Peso', 'Importe']}>
          {h.pedidos.map((p) => (
            <tr key={p.pedido.id}>
              <td><Link className="font-semibold text-mar-700 underline" to={`/pedidos/${p.pedido.id}`}>{p.pedido.folio}</Link></td>
              <td>{fechaCorta(p.pedido.fecha)}</td>
              <td>
                {p.lineas.map((l) => (
                  <p key={l.linea.id}>{numero(l.linea.bolsas)} × {porId(datos.productos, l.linea.producto_id).nombre} {porId(datos.presentaciones, l.linea.presentacion_id).nombre}</p>
                ))}
              </td>
              <td><EstadoDePedido estado={p.estado} /></td>
              <td className="tabular-nums">{kg(p.kg)}</td>
              <td className="tabular-nums">{pesos(p.importe)}</td>
            </tr>
          ))}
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
    </Pagina>
  )
}

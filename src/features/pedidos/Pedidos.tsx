import { useState } from 'react'
import { Link } from 'react-router'
import { EstadoDePedido } from '../../components/EtiquetaEstado.tsx'
import { Avance, Boton, Campo, claseCampo, Etiqueta, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { crearPedido } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy, sumarDias } from '../../domain/fechas.ts'
import { numero, porId, sumar } from '../../domain/formato.ts'
import { avanceDePedido, conteoPorCliente, estaAtrasado, estadoDePedido } from '../../domain/pedidos.ts'

const lineaVacia = { producto: '1', presentacion: '3', bolsas: '', precio: '' }

function NuevoPedido() {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [cliente, setCliente] = useState(String(datos.clientes[0].id))
  const [tipo, setTipo] = useState<'venta' | 'maquila'>('maquila')
  const [compromiso, setCompromiso] = useState(sumarDias(hoy(), 7))
  const [lineas, setLineas] = useState([lineaVacia])
  const editar = (n: number, cambio: Partial<typeof lineaVacia>) => setLineas(lineas.map((l, i) => (i === n ? { ...l, ...cambio } : l)))

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() =>
          crearPedido(Number(cliente), tipo, hoy(), compromiso, lineas.map((l) => ({
            producto_id: Number(l.producto), presentacion_id: Number(l.presentacion),
            bolsas: Number(l.bolsas), precio_bolsa: Number(l.precio || 0),
          }))),
        ).then((ok) => ok && setLineas([lineaVacia]))
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo etiqueta="Cliente">
          <select className={claseCampo} value={cliente} onChange={(e) => setCliente(e.target.value)}>
            {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Tipo">
          <select className={claseCampo} value={tipo} onChange={(e) => setTipo(e.target.value as 'venta' | 'maquila')}>
            <option value="maquila">Maquila</option><option value="venta">Venta</option>
          </select>
        </Campo>
        <Campo etiqueta="Fecha de entrega">
          <input type="date" required min={hoy()} className={claseCampo} value={compromiso} onChange={(e) => setCompromiso(e.target.value)} />
        </Campo>
      </div>
      {lineas.map((l, n) => (
        <div key={n} className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <Campo etiqueta="Producto">
            <select className={claseCampo} value={l.producto} onChange={(e) => editar(n, { producto: e.target.value })}>
              {datos.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tamaño">
            <select className={claseCampo} value={l.presentacion} onChange={(e) => editar(n, { presentacion: e.target.value })}>
              {datos.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Bolsas"><input type="number" min="1" step="1" required className={claseCampo} value={l.bolsas} onChange={(e) => editar(n, { bolsas: e.target.value })} /></Campo>
          <Campo etiqueta="Precio por bolsa ($)"><input type="number" min="0" step="0.01" required className={claseCampo} value={l.precio} onChange={(e) => editar(n, { precio: e.target.value })} /></Campo>
          <Boton variante="secundario" disabled={lineas.length === 1} onClick={() => setLineas(lineas.filter((_, i) => i !== n))}>Quitar</Boton>
        </div>
      ))}
      <div className="flex gap-3">
        <Boton variante="secundario" onClick={() => setLineas([...lineas, lineaVacia])}>+ Otro producto</Boton>
        <Boton type="submit" disabled={ocupado}>Crear pedido</Boton>
      </div>
      <MensajeError>{error}</MensajeError>
    </form>
  )
}

export function Pedidos() {
  const { datos } = useDatos()
  const [filtro, setFiltro] = useState<'todos' | 'maquila' | 'venta'>('todos')
  const pedidos = datos.pedidos
    .filter((p) => filtro === 'todos' || p.tipo === filtro)
    .map((p) => ({ p, estado: estadoDePedido(datos, p.id), avance: avanceDePedido(datos, p.id) }))
    // Primero lo pendiente, por fecha de entrega.
    .sort((a, b) => Number(a.estado === 'Entregado') - Number(b.estado === 'Entregado') || a.p.fecha_compromiso.localeCompare(b.p.fecha_compromiso))

  return (
    <Pagina
      titulo="Pedidos y maquila"
      acciones={
        <div className="flex gap-2" role="group" aria-label="Filtrar pedidos">
          {(['todos', 'maquila', 'venta'] as const).map((f) => (
            <Boton key={f} variante={filtro === f ? 'primario' : 'secundario'} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
              {f === 'todos' ? 'Todos' : f === 'maquila' ? 'Maquila' : 'Venta'}
            </Boton>
          ))}
        </div>
      }
    >
      <Tarjeta>
        <Tabla columnas={['Pedido', 'Cliente', 'Entrega', 'Estado', 'Envasado', 'Enviado']}>
          {pedidos.map(({ p, estado, avance }) => {
            const pedidas = sumar(avance, (a) => a.linea.bolsas)
            const envasadas = sumar(avance, (a) => a.envasadas)
            const enviadas = sumar(avance, (a) => a.enviadas)
            return (
              <tr key={p.id}>
                <td><Link className="font-semibold text-mar-700 underline" to={`/pedidos/${p.id}`}>{p.folio}</Link></td>
                <td className="whitespace-normal!">
                  {porId(datos.clientes, p.cliente_id).nombre}
                  <span className="block text-xs text-piedra-500">{p.tipo === 'maquila' ? 'Maquila' : 'Venta'}</span>
                </td>
                <td>{fechaCorta(p.fecha_compromiso)} {estaAtrasado(datos, p, hoy()) && <Etiqueta tono="sol">Atrasado</Etiqueta>}</td>
                <td><EstadoDePedido estado={estado} /></td>
                <td><Avance valor={envasadas} total={pedidas} /><span className="text-xs text-piedra-500">{numero(envasadas)} de {numero(pedidas)}</span></td>
                <td><Avance valor={enviadas} total={pedidas} /><span className="text-xs text-piedra-500">{numero(enviadas)} de {numero(pedidas)}</span></td>
              </tr>
            )
          })}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Conteo de maquila por cliente y tamaño">
        <Tabla columnas={['Cliente', 'Producto', 'Tamaño', 'Pedidas', 'Maquiladas', 'Enviadas', 'Por enviar']}>
          {conteoPorCliente(datos, 'maquila').map((f) => (
            <tr key={`${f.cliente_id}-${f.producto_id}-${f.presentacion_id}`}>
              <td>{porId(datos.clientes, f.cliente_id).nombre}</td>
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
      <Tarjeta titulo="Nuevo pedido"><NuevoPedido /></Tarjeta>
    </Pagina>
  )
}

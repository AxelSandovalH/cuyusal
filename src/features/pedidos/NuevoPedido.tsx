import { useState } from 'react'
import { Boton, Campo, claseCampo, MensajeError } from '../../components/ui.tsx'
import { crearPedido } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Pedido } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { hoy, sumarDias } from '../../domain/fechas.ts'

const lineaVacia = { producto: '1', presentacion: '3', bolsas: '', precio: '' }

export function NuevoPedido({ clienteId, tipo, alCrear }: { clienteId: number; tipo: Pedido['tipo']; alCrear: () => void }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [compromiso, setCompromiso] = useState(sumarDias(hoy(), 7))
  const [lineas, setLineas] = useState([lineaVacia])
  const editar = (n: number, cambio: Partial<typeof lineaVacia>) => setLineas(lineas.map((l, i) => (i === n ? { ...l, ...cambio } : l)))

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() =>
          crearPedido(clienteId, tipo, hoy(), compromiso, lineas.map((l) => ({
            producto_id: Number(l.producto), presentacion_id: Number(l.presentacion),
            bolsas: Number(l.bolsas), precio_bolsa: Number(l.precio || 0),
          }))),
        ).then((ok) => ok && alCrear())
      }}
    >
      <div className="max-w-xs">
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
        <Boton type="submit" disabled={ocupado}>{tipo === 'venta' ? 'Crear pedido' : 'Crear orden'}</Boton>
      </div>
      <MensajeError>{error}</MensajeError>
    </form>
  )
}

import { useState } from 'react'
import { Boton, Campo, claseCampo, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { guardarProductoEnLinea } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { ProductoEnLinea } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { porId } from '../../domain/formato.ts'

function Fila({ item }: { item: ProductoEnLinea }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [precio, setPrecio] = useState(String(item.precio_bolsa))
  const nombre = `${porId(datos.productos, item.producto_id).nombre} ${porId(datos.presentaciones, item.presentacion_id).nombre}`
  return (
    <tr>
      <td className="font-semibold">{nombre}<MensajeError>{error}</MensajeError></td>
      <td>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void ejecutar(() => guardarProductoEnLinea({ ...item, precio_bolsa: Number(precio) })) }}>
          <span>$</span>
          <input aria-label={`Precio de ${nombre}`} type="number" min="0.01" step="0.01" required className={`${claseCampo} w-24!`} value={precio} onChange={(e) => setPrecio(e.target.value)} />
          {Number(precio) !== item.precio_bolsa && <Boton type="submit" disabled={ocupado}>Guardar</Boton>}
        </form>
      </td>
      <td>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5" checked={item.visible} disabled={ocupado} onChange={(e) => void ejecutar(() => guardarProductoEnLinea({ ...item, visible: e.target.checked }))} />
          {item.visible ? 'Visible' : 'Oculto'}
        </label>
      </td>
    </tr>
  )
}

export function CatalogoEnLinea() {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [nuevo, setNuevo] = useState({ producto: '1', presentacion: '1', precio: '' })
  const existe = datos.catalogo_publico.some((c) => c.producto_id === Number(nuevo.producto) && c.presentacion_id === Number(nuevo.presentacion))

  return (
    <Pagina
      titulo="Catálogo en línea"
      descripcion="Qué se vende en el portal público y a qué precio. Los pedidos ya recibidos conservan su precio."
      acciones={<a className="text-sm font-semibold text-mar-700 underline" href="/tienda" target="_blank" rel="noreferrer">Abrir portal público ↗</a>}
    >
      <Tarjeta>
        <Tabla columnas={['Producto', 'Precio por bolsa', 'En el portal']}>
          {datos.catalogo_publico.map((c) => <Fila key={`${c.producto_id}-${c.presentacion_id}-${c.precio_bolsa}`} item={c} />)}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Agregar al portal">
        <form
          className="grid items-end gap-3 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault()
            void ejecutar(() =>
              guardarProductoEnLinea({ producto_id: Number(nuevo.producto), presentacion_id: Number(nuevo.presentacion), precio_bolsa: Number(nuevo.precio), visible: true }),
            ).then((ok) => ok && setNuevo({ ...nuevo, precio: '' }))
          }}
        >
          <Campo etiqueta="Producto">
            <select className={claseCampo} value={nuevo.producto} onChange={(e) => setNuevo({ ...nuevo, producto: e.target.value })}>
              {datos.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tamaño">
            <select className={claseCampo} value={nuevo.presentacion} onChange={(e) => setNuevo({ ...nuevo, presentacion: e.target.value })}>
              {datos.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Precio por bolsa ($)">
            <input type="number" min="0.01" step="0.01" required className={claseCampo} value={nuevo.precio} onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })} />
          </Campo>
          <Boton type="submit" disabled={ocupado || existe}>{existe ? 'Ya está en la lista' : 'Agregar'}</Boton>
        </form>
        <MensajeError>{error}</MensajeError>
      </Tarjeta>
    </Pagina>
  )
}

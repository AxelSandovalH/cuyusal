import { useState } from 'react'
import { Boton, Campo, claseCampo, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { guardarTarifa } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Tarifa } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { porId } from '../../domain/formato.ts'

const clave = (t: Tarifa) => `${t.actividad_id}-${t.producto_id}-${t.presentacion_id}`

function FilaTarifa({ tarifa }: { tarifa: Tarifa }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [monto, setMonto] = useState(String(tarifa.monto))
  const actividad = porId(datos.actividades, tarifa.actividad_id)
  const cambio = monto !== '' && Number(monto) !== tarifa.monto

  return (
    <tr>
      <td className="font-semibold">{actividad.nombre}</td>
      <td>{tarifa.producto_id ? porId(datos.productos, tarifa.producto_id).nombre : 'Todos'}</td>
      <td>{tarifa.presentacion_id ? porId(datos.presentaciones, tarifa.presentacion_id).nombre : '—'}</td>
      <td>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const { id: _, ...datosTarifa } = tarifa
            void ejecutar(() => guardarTarifa({ ...datosTarifa, monto: Number(monto), vigente_desde: hoy() }))
          }}
        >
          <span>$</span>
          <input aria-label={`Tarifa de ${actividad.nombre}`} type="number" min="0" step="0.01" required className={`${claseCampo} w-24!`} value={monto} onChange={(e) => setMonto(e.target.value)} />
          <span className="text-piedra-500">por {actividad.unidad}</span>
          {cambio && <Boton type="submit" disabled={ocupado}>Guardar</Boton>}
        </form>
        <MensajeError>{error}</MensajeError>
      </td>
      <td className="text-piedra-500">{fechaCorta(tarifa.vigente_desde)}</td>
    </tr>
  )
}

export function Tarifas() {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [nueva, setNueva] = useState({ actividad: '3', producto: '', presentacion: '', monto: '' })

  // La vigente de cada combinación es la de fecha más reciente.
  const vigentes = new Map<string, Tarifa>()
  for (const t of [...datos.tarifas].sort((a, b) => a.vigente_desde.localeCompare(b.vigente_desde))) {
    if (t.vigente_desde <= hoy()) vigentes.set(clave(t), t)
  }
  const lista = [...vigentes.values()].sort(
    (a, b) => a.actividad_id - b.actividad_id || (a.producto_id ?? 0) - (b.producto_id ?? 0) || (a.presentacion_id ?? 0) - (b.presentacion_id ?? 0),
  )
  const esEnvasado = porId(datos.actividades, Number(nueva.actividad)).suma_inventario

  return (
    <Pagina titulo="Tarifas de destajo" descripcion="Un cambio vale desde hoy. Lo ya capturado conserva la tarifa que tenía. Si hay una tarifa por producto o tamaño, gana sobre la general.">
      <Tarjeta>
        <Tabla columnas={['Actividad', 'Producto', 'Tamaño', 'Pago', 'Desde']}>
          {lista.map((t) => <FilaTarifa key={`${t.id}-${t.monto}`} tarifa={t} />)}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Agregar tarifa especial">
        <form
          className="grid items-end gap-3 sm:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault()
            void ejecutar(() =>
              guardarTarifa({
                actividad_id: Number(nueva.actividad),
                producto_id: nueva.producto ? Number(nueva.producto) : null,
                presentacion_id: esEnvasado && nueva.presentacion ? Number(nueva.presentacion) : null,
                monto: Number(nueva.monto),
                vigente_desde: hoy(),
              }),
            ).then((ok) => ok && setNueva({ ...nueva, monto: '' }))
          }}
        >
          <Campo etiqueta="Actividad">
            <select className={claseCampo} value={nueva.actividad} onChange={(e) => setNueva({ ...nueva, actividad: e.target.value })}>
              {datos.actividades.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Producto">
            <select className={claseCampo} value={nueva.producto} onChange={(e) => setNueva({ ...nueva, producto: e.target.value })}>
              <option value="">Todos</option>
              {datos.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tamaño (envasado)">
            <select className={claseCampo} disabled={!esEnvasado} value={nueva.presentacion} onChange={(e) => setNueva({ ...nueva, presentacion: e.target.value })}>
              <option value="">Todos</option>
              {datos.presentaciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Pago por unidad ($)">
            <input type="number" min="0" step="0.01" required className={claseCampo} value={nueva.monto} onChange={(e) => setNueva({ ...nueva, monto: e.target.value })} />
          </Campo>
          <Boton type="submit" disabled={ocupado}>Agregar</Boton>
        </form>
        <MensajeError>{error}</MensajeError>
      </Tarjeta>
    </Pagina>
  )
}

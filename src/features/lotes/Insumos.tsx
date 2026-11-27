import { useState } from 'react'
import { Boton, BotonConfirmar, Campo, claseCampo, MensajeError, Tabla } from '../../components/ui.tsx'
import { agregarInsumo, anularInsumo } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { numero, pesos, porId } from '../../domain/formato.ts'

export function InsumosDeLote({ loteId }: { loteId: number }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const inicial = (id: number) => ({
    insumo: String(id), cantidad: '', merma: '', costo: String(porId(datos.insumos, id).costo_unitario), nota: '',
  })
  const [f, setF] = useState(() => inicial(datos.insumos[0].id))
  const usados = datos.lote_insumos.filter((i) => i.lote_id === loteId && !i.anulado)
  const insumo = porId(datos.insumos, Number(f.insumo))

  return (
    <div className="space-y-4">
      {usados.length === 0 ? <p className="text-sm text-piedra-500">Todavía no se registran insumos.</p> : (
        <Tabla columnas={['Insumo', 'Fecha', 'Usado', 'Merma', 'Costo unitario', 'Importe', '']}>
          {usados.map((u) => {
            const i = porId(datos.insumos, u.insumo_id)
            return (
              <tr key={u.id}>
                <td className="font-semibold">{i.nombre}{u.nota && <span className="block text-xs font-normal text-piedra-500">{u.nota}</span>}</td>
                <td>{fechaCorta(u.fecha)}</td>
                <td className="tabular-nums">{numero(u.cantidad)}</td>
                <td className="tabular-nums">{u.cantidad_merma ? numero(u.cantidad_merma) : '—'}</td>
                <td className="tabular-nums">{pesos(u.costo_unitario)}</td>
                <td className="tabular-nums">{pesos((u.cantidad + u.cantidad_merma) * u.costo_unitario)}</td>
                <td><BotonConfirmar texto="Anular" confirmar="Sí, anular" onConfirmar={() => void ejecutar(() => anularInsumo(u.id))} /></td>
              </tr>
            )
          })}
        </Tabla>
      )}
      <form
        className="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-6"
        onSubmit={(e) => {
          e.preventDefault()
          void ejecutar(() =>
            agregarInsumo({
              lote_id: loteId, insumo_id: insumo.id, fecha: hoy(), cantidad: Number(f.cantidad || 0),
              cantidad_merma: Number(f.merma || 0), costo_unitario: Number(f.costo), nota: f.nota.trim() || null,
            }),
          ).then((ok) => ok && setF(inicial(insumo.id)))
        }}
      >
        <Campo etiqueta="Insumo o gasto">
          <select className={claseCampo} value={f.insumo} onChange={(e) => setF(inicial(Number(e.target.value)))}>
            {datos.insumos.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta={`Usado (${insumo.unidad})`}>
          <input type="number" min="0" step="0.01" required={!f.merma} className={claseCampo} value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: e.target.value })} />
        </Campo>
        <Campo etiqueta="Dañado o perdido">
          <input type="number" min="0" step="0.01" className={claseCampo} value={f.merma} onChange={(e) => setF({ ...f, merma: e.target.value })} />
        </Campo>
        <Campo etiqueta="Costo unitario ($)">
          <input type="number" min="0" step="0.01" required className={claseCampo} value={f.costo} onChange={(e) => setF({ ...f, costo: e.target.value })} />
        </Campo>
        <Campo etiqueta="Nota (opcional)">
          <input className={claseCampo} value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} />
        </Campo>
        <Boton type="submit" disabled={ocupado}>Agregar</Boton>
      </form>
      <MensajeError>{error}</MensajeError>
    </div>
  )
}

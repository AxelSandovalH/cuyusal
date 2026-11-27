import { useState } from 'react'
import { Boton, BotonConfirmar, Campo, claseCampo, Etiqueta, MensajeError, Tabla } from '../../components/ui.tsx'
import { agregarMermaSal, anularMermaSal } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Lote } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { mermasDeLote } from '../../domain/costos.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { kg, numero, pesos, porcentaje } from '../../domain/formato.ts'

export function MermasDeLote({ lote }: { lote: Lote }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const mermas = mermasDeLote(datos, lote.id)
  const registradas = datos.mermas_sal.filter((m) => m.lote_id === lote.id && !m.anulado)

  return (
    <div className="space-y-4">
      {mermas.length === 0 ? <p className="text-sm text-piedra-500">Sin mermas medidas todavía.</p> : (
        <Tabla columnas={['Concepto', 'Perdido', 'Real', 'Esperada', 'Costo de lo perdido', 'De más']}>
          {mermas.map((m, i) => {
            const excede = m.realPct !== null && m.esperadaPct !== null && m.realPct > m.esperadaPct
            return (
              <tr key={i}>
                <td className="font-semibold whitespace-normal">{m.concepto}</td>
                <td className="tabular-nums">{numero(m.cantidad)} {m.unidad}{m.unidad !== 'kg' && m.cantidad !== 1 && 's'}</td>
                <td>{m.realPct === null ? '—' : excede ? <Etiqueta tono="sol">{porcentaje(m.realPct)}</Etiqueta> : porcentaje(m.realPct)}</td>
                <td>{m.esperadaPct === null ? '—' : porcentaje(m.esperadaPct)}</td>
                <td className="tabular-nums">{m.valor === null ? 'Falta costo' : pesos(m.valor)}</td>
                <td className="tabular-nums">{m.valorDeMas === null ? '—' : pesos(m.valorDeMas)}</td>
              </tr>
            )
          })}
        </Tabla>
      )}
      <p className="text-xs text-piedra-500">
        En secado casi todo lo perdido es agua: solo se valúa lo que pasa de lo esperado. En ingredientes, "de más" es lo que excede la merma de la receta.
      </p>

      {lote.peso_seco_kg !== null && lote.estado !== 'cerrado' && (
        <form
          className="grid items-end gap-3 sm:grid-cols-[10rem_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault()
            void ejecutar(() => agregarMermaSal({ lote_id: lote.id, fecha: hoy(), kg: Number(cantidad), motivo: motivo.trim() })).then(
              (ok) => { if (ok) { setCantidad(''); setMotivo('') } },
            )
          }}
        >
          <Campo etiqueta="Sal perdida (kg)">
            <input type="number" min="0.01" step="0.01" required className={claseCampo} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </Campo>
          <Campo etiqueta="¿Qué pasó?">
            <input required pattern=".*\S.*" className={claseCampo} placeholder="Derrame, humedad, bolsas rotas…" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
          <Boton type="submit" disabled={ocupado}>Registrar merma</Boton>
        </form>
      )}
      {registradas.length > 0 && (
        <ul className="divide-y divide-sal-200 text-sm">
          {registradas.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{fechaCorta(m.fecha)} · {kg(m.kg)} · {m.motivo}</span>
              {lote.estado !== 'cerrado' && <BotonConfirmar texto="Anular" confirmar="Sí, anular" onConfirmar={() => void ejecutar(() => anularMermaSal(m.id))} />}
            </li>
          ))}
        </ul>
      )}
      <MensajeError>{error}</MensajeError>
    </div>
  )
}

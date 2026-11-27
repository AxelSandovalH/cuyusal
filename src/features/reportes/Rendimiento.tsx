import { useState } from 'react'
import { SelectorSemana } from '../../components/SelectorSemana.tsx'
import { Etiqueta, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { fechaCorta, hoy, inicioSemana, sumarDias } from '../../domain/fechas.ts'
import { kg, numero, pesos, porId } from '../../domain/formato.ts'
import { rendimientoSemanal } from '../../domain/reportes.ts'

const SEMANAS = 6

export function Rendimiento() {
  const { datos } = useDatos()
  const [lunes, setLunes] = useState(() => inicioSemana(hoy()))
  const [elegido, setElegido] = useState(datos.trabajadores[0].id)
  const filas = datos.trabajadores.map((t) => ({
    t,
    actual: rendimientoSemanal(datos, t.id, lunes),
    anterior: rendimientoSemanal(datos, t.id, sumarDias(lunes, -7)),
  }))
  const historia = Array.from({ length: SEMANAS }, (_, i) => {
    const semana = sumarDias(lunes, -7 * (SEMANAS - 1 - i))
    return { semana, ...rendimientoSemanal(datos, elegido, semana) }
  })
  const tope = Math.max(1, ...historia.map((h) => h.pago))

  return (
    <Pagina
      titulo="Rendimiento por trabajador"
      descripcion="Unidades y pago por semana. No se miden horas. La semana actual puede estar incompleta."
      acciones={<SelectorSemana lunes={lunes} onCambiar={setLunes} />}
    >
      <Tarjeta>
        <Tabla columnas={['Persona', ...datos.actividades.map((a) => `${a.nombre} (${a.unidad})`), 'Kg envasados', 'Días', 'Pago', 'Por día', 'Contra semana anterior']}>
          {filas.map(({ t, actual, anterior }) => {
            const cambio = anterior.pago ? ((actual.pago - anterior.pago) / anterior.pago) * 100 : null
            return (
              <tr key={t.id} className={t.id === elegido ? 'bg-mar-50' : ''}>
                <td><button type="button" aria-pressed={t.id === elegido} className="text-left font-semibold text-mar-700" onClick={() => setElegido(t.id)}>{t.nombre}</button></td>
                {actual.porActividad.map((a) => <td key={a.actividad.id} className="tabular-nums">{a.cantidad ? numero(a.cantidad) : '—'}</td>)}
                <td className="tabular-nums">{kg(actual.kgEnvasados)}</td>
                <td>{actual.diasTrabajados}</td>
                <td className="font-semibold tabular-nums">{pesos(actual.pago)}</td>
                <td className="tabular-nums">{pesos(actual.pagoPorDia)}</td>
                <td>{cambio === null ? '—' : <Etiqueta tono={cambio >= 0 ? 'verde' : 'sol'}>{cambio >= 0 ? '▲' : '▼'} {numero(Math.abs(cambio))} %</Etiqueta>}</td>
              </tr>
            )
          })}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo={`Últimas ${SEMANAS} semanas · ${porId(datos.trabajadores, elegido).nombre}`}>
        <ul className="space-y-2">
          {historia.map((h) => (
            <li key={h.semana} className="grid grid-cols-[5rem_1fr_7rem] items-center gap-3 text-sm sm:grid-cols-[5rem_1fr_7rem_9rem]">
              <span className="text-piedra-500">{fechaCorta(h.semana)}</span>
              <span className="h-5 rounded bg-sal-100"><span className="block h-full rounded bg-mar-500" style={{ width: `${(h.pago / tope) * 100}%` }} /></span>
              <span className="text-right font-semibold tabular-nums">{pesos(h.pago)}</span>
              <span className="hidden text-right text-piedra-500 tabular-nums sm:block">{kg(h.kgEnvasados)} envasados</span>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </Pagina>
  )
}

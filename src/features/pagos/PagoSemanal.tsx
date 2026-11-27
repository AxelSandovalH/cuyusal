import { useState } from 'react'
import { SelectorSemana } from '../../components/SelectorSemana.tsx'
import { Boton, BotonConfirmar, claseCampo, Cifra, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { anularRegistro, corregirCantidad } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Registro } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { describirRegistro, importe, pagoSemanal } from '../../domain/destajo.ts'
import { diasDeSemana, fechaDia, hoy, inicioSemana } from '../../domain/fechas.ts'
import { cantidadConUnidad, pesos, porId, sumar } from '../../domain/formato.ts'

function FilaRegistro({ registro }: { registro: Registro }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [edicion, setEdicion] = useState<string | null>(null)
  const unidad = porId(datos.actividades, registro.actividad_id).unidad

  return (
    <tr>
      <td>{fechaDia(registro.fecha)}</td>
      <td>
        {describirRegistro(datos, registro)}
        <span className="text-piedra-500"> · {porId(datos.lotes, registro.lote_id).folio}</span>
        <MensajeError>{error}</MensajeError>
      </td>
      <td>
        {edicion === null ? (
          cantidadConUnidad(registro.cantidad, unidad)
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void ejecutar(() => corregirCantidad(registro.id, Number(edicion))).then((ok) => ok && setEdicion(null))
            }}
          >
            <input aria-label="Nueva cantidad" autoFocus type="number" min={unidad === 'kg' ? '0.01' : '1'} step={unidad === 'kg' ? '0.01' : '1'} required className={`${claseCampo} w-28!`} value={edicion} onChange={(e) => setEdicion(e.target.value)} />
            <Boton type="submit" disabled={ocupado}>Guardar</Boton>
            <Boton variante="secundario" onClick={() => setEdicion(null)}>Cancelar</Boton>
          </form>
        )}
      </td>
      <td className="tabular-nums">{pesos(registro.tarifa_aplicada)}</td>
      <td className="font-semibold tabular-nums">{pesos(importe(registro))}</td>
      <td className="text-right print:hidden">
        {edicion === null && (
          <span className="inline-flex items-center gap-3">
            <Boton variante="texto" onClick={() => setEdicion(String(registro.cantidad))}>Corregir</Boton>
            <BotonConfirmar texto="Anular" confirmar="Sí, anular" onConfirmar={() => void ejecutar(() => anularRegistro(registro.id))} />
          </span>
        )}
      </td>
    </tr>
  )
}

export function PagoSemanal() {
  const { datos } = useDatos()
  const [lunes, setLunes] = useState(() => inicioSemana(hoy()))
  const [abierto, setAbierto] = useState<number | null>(null)
  const pagos = pagoSemanal(datos.registros_produccion, lunes)
  const filas = datos.trabajadores
    .map((t) => ({ trabajador: t, pago: pagos.find((p) => p.trabajador_id === t.id) }))
    .filter((f) => f.pago || f.trabajador.activo)
  const dias = diasDeSemana(lunes)
  const total = sumar(pagos, (p) => Math.round(p.total * 100)) / 100

  return (
    <Pagina
      titulo="Pago semanal"
      descripcion="Destajo de lunes a domingo. Toca un nombre para ver y corregir su detalle."
      acciones={<SelectorSemana lunes={lunes} onCambiar={(l) => { setLunes(l); setAbierto(null) }} />}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Cifra etiqueta="Total a pagar" valor={pesos(total)} />
        <Cifra etiqueta="Personas con trabajo registrado" valor={pagos.length} />
      </div>
      <Tarjeta>
        <Tabla columnas={['Persona', ...dias.map(fechaDia), 'Total']}>
          {filas.map(({ trabajador, pago }) => (
              <tr key={trabajador.id} className={abierto === trabajador.id ? 'bg-mar-50' : ''}>
                <td>
                  <button type="button" aria-expanded={abierto === trabajador.id} disabled={!pago} className="text-left font-semibold text-mar-700 disabled:text-piedra-500" onClick={() => setAbierto(abierto === trabajador.id ? null : trabajador.id)}>
                    {trabajador.nombre}
                  </button>
                </td>
                {dias.map((d, i) => (
                  <td key={d} className="tabular-nums">{pago?.porDia[i] ? pesos(pago.porDia[i]) : <span className="text-sal-300">—</span>}</td>
                ))}
                <td className="font-bold tabular-nums">{pesos(pago?.total ?? 0)}</td>
              </tr>
          ))}
        </Tabla>
      </Tarjeta>
      {abierto !== null && pagos.some((p) => p.trabajador_id === abierto) && (
        <Tarjeta titulo={`Detalle de ${porId(datos.trabajadores, abierto).nombre}`}>
          <Tabla columnas={['Día', 'Trabajo', 'Cantidad', 'Tarifa', 'Importe', '']}>
            {pagos.find((p) => p.trabajador_id === abierto)!.registros.map((r) => (
              <FilaRegistro key={r.id} registro={r} />
            ))}
          </Tabla>
        </Tarjeta>
      )}
    </Pagina>
  )
}

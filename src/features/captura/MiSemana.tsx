import { Link, useParams } from 'react-router'
import { BotonConfirmar, MensajeError, Tarjeta } from '../../components/ui.tsx'
import { anularRegistro } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import { useAccion } from '../../data/useAccion.ts'
import { describirRegistro, importe, pagoSemanal } from '../../domain/destajo.ts'
import { fechaLarga, hoy, inicioSemana } from '../../domain/fechas.ts'
import { cantidadConUnidad, pesos, porId } from '../../domain/formato.ts'

export function MiSemana() {
  const { datos } = useDatos()
  const id = Number(useParams().trabajadorId)
  const { ejecutar, error } = useAccion()
  const trabajador = datos.trabajadores.find((t) => t.id === id)
  if (!trabajador) return <Link to="/captura" className="text-mar-700 underline">Elegir nombre</Link>

  const fechaHoy = hoy()
  const semana = pagoSemanal(datos.registros_produccion, inicioSemana(fechaHoy)).find((p) => p.trabajador_id === id)
  const dias = [...new Set((semana?.registros ?? []).map((r) => r.fecha))].reverse()

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Hola, {trabajador.nombre.split(' ')[0]}</h1>
        <Link to="/captura" className="text-sm font-semibold text-mar-700 underline">Cambiar</Link>
      </div>

      <div className="rounded-2xl bg-marino-900 p-5 text-white">
        <p className="text-sm text-sal-300">Llevas ganado esta semana</p>
        <p className="text-4xl font-semibold tabular-nums">{pesos(semana?.total ?? 0)}</p>
      </div>

      <Link
        to={`/captura/${id}/nuevo`}
        className="flex min-h-16 items-center justify-center rounded-2xl bg-mar-700 text-xl font-bold text-white active:bg-mar-800"
      >
        + Registrar trabajo
      </Link>

      <MensajeError>{error}</MensajeError>

      {dias.length === 0 && <p className="text-center text-piedra-500">Todavía no registras trabajo esta semana.</p>}
      {dias.map((dia) => (
        <Tarjeta key={dia} titulo={dia === fechaHoy ? 'Hoy' : fechaLarga(dia)}>
          <ul className="divide-y divide-sal-200">
            {semana!.registros.filter((r) => r.fecha === dia).reverse().map((r) => (
              <li key={r.id} className="py-2">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">{cantidadConUnidad(r.cantidad, porId(datos.actividades, r.actividad_id).unidad)}</p>
                    <p className="text-sm text-piedra-500">{describirRegistro(datos, r)}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{pesos(importe(r))}</p>
                </div>
                {dia === fechaHoy && (
                  <div className="mt-1 text-right">
                    <BotonConfirmar texto="Deshacer" confirmar="Sí, quitar" onConfirmar={() => void ejecutar(() => anularRegistro(r.id))} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Tarjeta>
      ))}
    </div>
  )
}

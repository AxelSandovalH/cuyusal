import { Link } from 'react-router'
import { EstadoLote } from '../../components/EtiquetaEstado.tsx'
import { Cifra, Etiqueta, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { rentabilidadDeLote } from '../../domain/costos.ts'
import { pesos, porcentaje, porId, sumar } from '../../domain/formato.ts'

export function Rentabilidad() {
  const { datos } = useDatos()
  const filas = [...datos.lotes].reverse().map((lote) => ({ lote, r: rentabilidadDeLote(datos, lote.id) }))
  const cerrados = filas.filter((f) => f.lote.estado === 'cerrado')

  return (
    <Pagina titulo="Ganancia por lote" descripcion="Venta menos sal, ingredientes, insumos y destajo. Un lote abierto carga todo su costo aunque falte venderlo. Cifras de ejemplo, sin impuestos.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Venta (todos los lotes)" valor={pesos(sumar(filas, (f) => f.r.ventas.total))} />
        <Cifra etiqueta="Costo (todos los lotes)" valor={pesos(sumar(filas, (f) => f.r.costos.total))} />
        <Cifra etiqueta="Ganancia de lotes cerrados" valor={pesos(sumar(cerrados, (f) => f.r.ganancia))} detalle={`${cerrados.length} ${cerrados.length === 1 ? 'lote cerrado' : 'lotes cerrados'}`} />
        <Cifra etiqueta="Merma de más (valor)" valor={pesos(sumar(filas, (f) => f.r.valorMermaDeMas))} />
      </div>
      <Tarjeta>
        <Tabla columnas={['Lote', 'Venta', 'Costo', 'Ganancia', 'Margen', 'Merma de más']}>
          {filas.map(({ lote, r }) => (
            <tr key={lote.id}>
              <td>
                <Link className="font-semibold text-mar-700 underline" to={`/lotes/${lote.id}`}>{lote.folio}</Link>
                <span className="ml-2"><EstadoLote estado={lote.estado} /></span>
                <span className="block text-xs text-piedra-500">{porId(datos.productos, lote.producto_id).nombre}</span>
                {r.costos.faltantes.length > 0 && <Etiqueta tono="sol">Faltan costos</Etiqueta>}
              </td>
              <td className="tabular-nums">{pesos(r.ventas.total)}</td>
              <td className="tabular-nums">{pesos(r.costos.total)}</td>
              <td className={`font-semibold tabular-nums ${r.ganancia < 0 ? 'text-sol-700' : 'text-hoja-700'}`}>{pesos(r.ganancia)}</td>
              <td className="tabular-nums">{r.margenPct === null ? '—' : porcentaje(r.margenPct)}</td>
              <td className="tabular-nums">{pesos(r.valorMermaDeMas)}</td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
    </Pagina>
  )
}

import { Cifra, Etiqueta, Tabla, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { rentabilidadDeLote } from '../../domain/costos.ts'
import { numero, pesos, porcentaje } from '../../domain/formato.ts'

export function Ganancia({ loteId }: { loteId: number }) {
  const { datos } = useDatos()
  const r = rentabilidadDeLote(datos, loteId)
  const costos = [
    ['Sal (sacos)', r.costos.sal],
    ['Ingredientes', r.costos.ingredientes],
    ['Insumos y otros gastos', r.costos.insumos],
    ['Destajo', r.costos.destajo],
  ] as const
  const ventas = [
    ['Ya enviado', r.ventas.enviada],
    ['En tarima, por enviar', r.ventas.porEnviar],
    ['En bodega, con pedido', r.ventas.enBodega],
  ] as const

  return (
    <Tarjeta titulo="Ganancia del lote" acciones={<Etiqueta tono={r.definitiva ? 'verde' : 'sol'}>{r.definitiva ? 'Lote cerrado' : 'Provisional'}</Etiqueta>}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Venta" valor={pesos(r.ventas.total)} />
        <Cifra etiqueta="Costo" valor={pesos(r.costos.total)} />
        <Cifra
          etiqueta={r.ganancia < 0 ? 'Pérdida a la fecha' : 'Ganancia a la fecha'}
          valor={<span className={r.ganancia < 0 ? 'text-sol-700' : 'text-hoja-700'}>{pesos(r.ganancia)}</span>}
          detalle={r.margenPct === null ? 'Sin ventas todavía' : `Margen ${porcentaje(r.margenPct)}`}
        />
        <Cifra etiqueta="Valor de la merma de más" valor={pesos(r.valorMermaDeMas)} detalle="Ya incluida en el costo" />
      </div>
      {r.costos.faltantes.length > 0 && (
        <p className="mt-3 rounded-lg bg-sol-50 px-3 py-2 text-sm text-sol-700">
          <strong>La ganancia está incompleta.</strong> Falta capturar: {r.costos.faltantes.join(', ')}.
        </p>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[{ titulo: 'Costos', filas: costos, total: r.costos.total }, { titulo: 'Ventas', filas: ventas, total: r.ventas.total }].map((g) => (
          <Tabla key={g.titulo} columnas={[g.titulo, 'Importe']}>
            {g.filas.map(([nombre, importe]) => (
              <tr key={nombre}><td>{nombre}</td><td className="text-right tabular-nums">{pesos(importe)}</td></tr>
            ))}
            <tr className="font-bold"><td>Total</td><td className="text-right tabular-nums">{pesos(g.total)}</td></tr>
          </Tabla>
        ))}
      </div>
      <p className="mt-3 text-xs text-piedra-500">
        Mientras el lote tenga sal sin envasar, su costo ya cuenta completo pero su venta no. No incluye luz, renta ni impuestos.
        {r.ventas.bolsasSinPrecio > 0 && ` Hay ${numero(r.ventas.bolsasSinPrecio)} bolsas sin pedido que no se valúan.`}
      </p>
    </Tarjeta>
  )
}

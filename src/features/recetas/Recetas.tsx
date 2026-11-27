import { useState } from 'react'
import { Link } from 'react-router'
import { Boton, Campo, claseCampo, Etiqueta, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { guardarReceta } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Receta } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { kg, porcentaje, porId } from '../../domain/formato.ts'
import { calcularIngredientes, compararMerma } from '../../domain/mermas.ts'

function Calculadora() {
  const { datos } = useDatos()
  const [receta, setReceta] = useState(String(datos.recetas.find((r) => r.nombre === 'Ajo')?.id ?? datos.recetas[0].id))
  const [kilos, setKilos] = useState('10')
  const filas = calcularIngredientes(datos.receta_ingredientes.filter((i) => i.receta_id === Number(receta)), Number(kilos) || 0)
  return (
    <Tarjeta titulo="¿Cuánto ingrediente comprar?">
      <div className="grid max-w-md grid-cols-2 gap-3">
        <Campo etiqueta="Sabor">
          <select className={claseCampo} value={receta} onChange={(e) => setReceta(e.target.value)}>
            {datos.recetas.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Kilos de sal limpia">
          <input type="number" min="0" step="0.01" className={claseCampo} value={kilos} onChange={(e) => setKilos(e.target.value)} />
        </Campo>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {filas.map((f) => (
          <li key={f.ingrediente_id} className="rounded-xl bg-mar-50 p-4">
            <p className="font-semibold">{porId(datos.ingredientes, f.ingrediente_id).nombre}</p>
            <p className="text-3xl font-semibold text-mar-800 tabular-nums">Comprar {kg(f.kg_a_comprar)}</p>
            <p className="text-sm text-piedra-700">para obtener {kg(f.kg_requerido)} limpios (merma esperada {porcentaje(f.merma_esperada_pct)})</p>
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

function EditorReceta({ receta }: { receta: Receta }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const guardados = datos.receta_ingredientes
    .filter((i) => i.receta_id === receta.id)
    .map((i) => ({ ingrediente_id: i.ingrediente_id, kg: String(i.kg_por_kg_sal), merma: String(i.merma_esperada_pct) }))
  const [filas, setFilas] = useState(guardados)
  const cambio = JSON.stringify(filas) !== JSON.stringify(guardados)
  const editar = (n: number, campo: 'kg' | 'merma', valor: string) =>
    setFilas(filas.map((f, i) => (i === n ? { ...f, [campo]: valor } : f)))

  return (
    <Tarjeta titulo={porId(datos.productos, receta.producto_id).nombre}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void ejecutar(() =>
            guardarReceta(receta.id, filas.map((f) => ({ ingrediente_id: f.ingrediente_id, kg_por_kg_sal: Number(f.kg), merma_esperada_pct: Number(f.merma) }))),
          )
        }}
      >
        {filas.map((f, n) => {
          const nombre = porId(datos.ingredientes, f.ingrediente_id).nombre
          return (
            <div key={f.ingrediente_id} className="grid grid-cols-[1fr_6rem_6rem] items-end gap-2">
              <p className="pb-2 text-sm font-semibold">{nombre}</p>
              <Campo etiqueta="kg por kg sal">
                <input aria-label={`Kg de ${nombre} por kg de sal`} type="number" min="0.0001" step="0.0001" required className={claseCampo} value={f.kg} onChange={(e) => editar(n, 'kg', e.target.value)} />
              </Campo>
              <Campo etiqueta="Merma %">
                <input aria-label={`Merma de ${nombre}`} type="number" min="0" max="99.99" step="0.01" required className={claseCampo} value={f.merma} onChange={(e) => editar(n, 'merma', e.target.value)} />
              </Campo>
            </div>
          )
        })}
        {cambio && <Boton type="submit" disabled={ocupado}>Guardar receta</Boton>}
        <MensajeError>{error}</MensajeError>
      </form>
    </Tarjeta>
  )
}

export function Recetas() {
  const { datos } = useDatos()
  const medidos = datos.lote_ingredientes
    .flatMap((i) => {
      const merma = compararMerma(i)
      return merma ? [{ i, merma, lote: porId(datos.lotes, i.lote_id) }] : []
    })
    .sort((a, b) => b.merma.diferenciaPuntos - a.merma.diferenciaPuntos)

  return (
    <Pagina titulo="Recetas y mermas" descripcion="Cantidades por kilo de sal limpia. La merma es el porcentaje de lo comprado que se pierde al limpiar o deshidratar.">
      <Calculadora />
      <Tarjeta titulo="Merma real contra esperada, por lote">
        <Tabla columnas={['Lote', 'Ingrediente', 'Comprado', 'Limpio', 'Esperada', 'Real', 'Diferencia']}>
          {medidos.map(({ i, merma, lote }) => (
            <tr key={`${i.lote_id}-${i.ingrediente_id}`}>
              <td><Link className="font-semibold text-mar-700 underline" to={`/lotes/${lote.id}`}>{lote.folio}</Link></td>
              <td>{porId(datos.ingredientes, i.ingrediente_id).nombre}</td>
              <td className="tabular-nums">{kg(i.kg_comprado!)}</td>
              <td className="tabular-nums">{kg(i.kg_limpio!)}</td>
              <td className="tabular-nums">{porcentaje(merma.mermaEsperada)}</td>
              <td className="tabular-nums">{porcentaje(merma.mermaReal)}</td>
              <td><Etiqueta tono={merma.diferenciaPuntos > 0 ? 'sol' : 'verde'}>{merma.diferenciaPuntos > 0 ? '+' : ''}{merma.diferenciaPuntos} pts</Etiqueta></td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
      <div className="grid gap-4 md:grid-cols-2">
        {datos.recetas.map((r) => (
          <EditorReceta key={`${r.id}-${JSON.stringify(datos.receta_ingredientes.filter((i) => i.receta_id === r.id))}`} receta={r} />
        ))}
      </div>
    </Pagina>
  )
}

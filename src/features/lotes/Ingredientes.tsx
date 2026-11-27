import { useState } from 'react'
import { Boton, claseCampo, Etiqueta, MensajeError, Tabla } from '../../components/ui.tsx'
import { medirIngrediente } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { LoteIngrediente } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { kg, porcentaje, porId } from '../../domain/formato.ts'
import { compararMerma, kgAComprar, mermaConjunta } from '../../domain/mermas.ts'

function Fila({ item }: { item: LoteIngrediente }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [comprado, setComprado] = useState(item.kg_comprado?.toString() ?? '')
  const [limpio, setLimpio] = useState(item.kg_limpio?.toString() ?? '')
  const [precio, setPrecio] = useState(item.precio_kg?.toString() ?? '')
  const merma = compararMerma(item)
  const cambio =
    comprado !== (item.kg_comprado?.toString() ?? '') ||
    limpio !== (item.kg_limpio?.toString() ?? '') ||
    precio !== (item.precio_kg?.toString() ?? '')
  const nombre = porId(datos.ingredientes, item.ingrediente_id).nombre
  const formulario = `ingrediente-${item.lote_id}-${item.ingrediente_id}`

  return (
    <tr>
      <td>
        <strong>{nombre}</strong>
        <span className="block text-xs text-piedra-500">Se necesitan {kg(item.kg_requerido)} limpios</span>
        <span className="block text-xs text-piedra-500">Comprar {kg(kgAComprar(item.kg_requerido, item.merma_esperada_pct))}</span>
        <MensajeError>{error}</MensajeError>
      </td>
      <td>
        <input form={formulario} aria-label={`Kg comprados de ${nombre}`} type="number" min="0.01" step="0.01" required className={`${claseCampo} w-20!`} value={comprado} onChange={(e) => setComprado(e.target.value)} />
      </td>
      <td>
        <input form={formulario} aria-label={`Kg limpios de ${nombre}`} type="number" min="0" step="0.01" max={comprado || undefined} className={`${claseCampo} w-20!`} value={limpio} onChange={(e) => setLimpio(e.target.value)} />
      </td>
      <td>
        <input form={formulario} aria-label={`Precio por kg de ${nombre}`} type="number" min="0" step="0.01" className={`${claseCampo} w-20!`} value={precio} onChange={(e) => setPrecio(e.target.value)} />
      </td>
      <td>
        {merma ? (
          <>
            <Etiqueta tono={merma.diferenciaPuntos > 0 ? 'sol' : 'verde'}>
              {porcentaje(merma.mermaReal)} ({merma.diferenciaPuntos > 0 ? '+' : ''}{merma.diferenciaPuntos} pts)
            </Etiqueta>
            {merma.kgDeMas > 0 && <span className="block text-xs text-piedra-500">{kg(merma.kgDeMas)} perdidos de más</span>}
            {merma.kgFaltantes > 0 && <span className="block text-xs text-sol-700">Faltan {kg(merma.kgFaltantes)} para la receta</span>}
          </>
        ) : (
          <span className="text-piedra-500">Por medir</span>
        )}
        <span className="block text-xs text-piedra-500">Esperada {porcentaje(item.merma_esperada_pct)}</span>
      </td>
      <td>
        <form
          id={formulario}
          onSubmit={(e) => {
            e.preventDefault()
            void ejecutar(() =>
              medirIngrediente(item.lote_id, item.ingrediente_id, {
                kg_comprado: Number(comprado),
                kg_limpio: limpio === '' ? null : Number(limpio),
                precio_kg: precio === '' ? null : Number(precio),
              }),
            )
          }}
        >
          {cambio && <Boton type="submit" disabled={ocupado}>Guardar</Boton>}
        </form>
      </td>
    </tr>
  )
}

export function IngredientesDeLote({ loteId }: { loteId: number }) {
  const { datos } = useDatos()
  const items = datos.lote_ingredientes.filter((i) => i.lote_id === loteId)
  const total = mermaConjunta(items)
  return (
    <>
      <Tabla columnas={['Ingrediente', 'Comprado (kg)', 'Limpio (kg)', 'Precio por kg ($)', 'Merma real', '']}>
        {items.map((i) => <Fila key={i.ingrediente_id} item={i} />)}
      </Tabla>
      {total && (
        <p className="mt-3 text-sm">
          Merma del lote: <strong>{porcentaje(total.real)}</strong> real contra {porcentaje(total.esperada)} esperada
          <span className={total.diferenciaPuntos > 0 ? 'text-sol-700' : 'text-hoja-700'}> ({total.diferenciaPuntos > 0 ? '+' : ''}{total.diferenciaPuntos} puntos).</span>
        </p>
      )}
    </>
  )
}

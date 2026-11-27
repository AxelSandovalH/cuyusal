import { useState } from 'react'
import { Boton } from '../../components/ui.tsx'
import type { Articulo } from '../../data/portal.ts'
import { type Carrito, llave } from '../../domain/carrito.ts'
import { pesos } from '../../domain/formato.ts'
import { Cantidad } from './Cantidad.tsx'

const fondos = { grano: 'from-mar-700 to-marino-900', flor: 'from-piedra-700 to-marino-900', sabor: 'from-sol-700 to-marino-900' }
const lemas = { grano: 'Sal de mar en grano', flor: 'Cosechada a mano', sabor: 'Sal con sabor' }

/** Un producto con sus tamaños. `opciones` son sus presentaciones a la venta. */
export function TarjetaProducto({ opciones, carrito, cambiar }: { opciones: Articulo[]; carrito: Carrito; cambiar: (clave: string, bolsas: number) => void }) {
  const [tamano, setTamano] = useState(opciones[0].presentacion_id)
  const articulo = opciones.find((o) => o.presentacion_id === tamano) ?? opciones[0]
  const bolsas = carrito[llave(articulo)] ?? 0
  const nombre = `${articulo.producto} ${articulo.presentacion}`

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-sal-200 bg-white">
      {/* Mientras no haya fotos autorizadas, cada tipo lleva un fondo de marca. */}
      <div className={`flex h-32 flex-col justify-end bg-gradient-to-br p-4 text-white ${fondos[articulo.tipo]}`}>
        <p className="text-xs tracking-wider text-sal-200 uppercase">{lemas[articulo.tipo]}</p>
        <h2 className="text-2xl leading-tight font-bold">{articulo.producto}</h2>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Tamaño de ${articulo.producto}`}>
          {opciones.map((o) => (
            <button
              key={o.presentacion_id}
              type="button"
              aria-pressed={o.presentacion_id === articulo.presentacion_id}
              onClick={() => setTamano(o.presentacion_id)}
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${o.presentacion_id === articulo.presentacion_id ? 'border-mar-700 bg-mar-50 text-mar-800' : 'border-sal-300'}`}
            >
              {o.presentacion}{carrito[llave(o)] ? ` · ${carrito[llave(o)]}` : ''}
            </button>
          ))}
        </div>
        <p className="mt-auto text-3xl font-semibold tabular-nums">
          {pesos(articulo.precio_bolsa)} <span className="text-sm font-normal text-piedra-500">por bolsa</span>
        </p>
        {bolsas === 0 ? (
          <Boton grande onClick={() => cambiar(llave(articulo), 1)}>Agregar</Boton>
        ) : (
          <div className="flex min-h-14 items-center justify-between gap-2">
            <Cantidad valor={bolsas} nombre={nombre} onCambiar={(n) => cambiar(llave(articulo), n)} />
            <span className="text-sm font-semibold tabular-nums">{pesos(bolsas * articulo.precio_bolsa)}</span>
          </div>
        )}
      </div>
    </li>
  )
}

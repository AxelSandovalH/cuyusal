import { useEffect, useState } from 'react'
import { Marca } from '../../components/Marca.tsx'
import { Boton } from '../../components/ui.tsx'
import { type Articulo, leerCatalogo } from '../../data/portal.ts'
import { type Carrito, ponerCantidad, resumenDeCarrito } from '../../domain/carrito.ts'
import { pesos } from '../../domain/formato.ts'
import { Pedido } from './Pedido.tsx'
import { TarjetaProducto } from './TarjetaProducto.tsx'

const categorias = { todos: 'Todos', grano: 'Sal de mar', flor: 'Flor de Sal', sabor: 'Sales de sabor' } as const
const GUARDADO = 'cuyusal-carrito'

function carritoGuardado(): Carrito {
  try {
    return JSON.parse(localStorage.getItem(GUARDADO) ?? '{}') as Carrito
  } catch {
    return {}
  }
}

/** Portal público de compra. No usa los datos de la administración. */
export function Portal() {
  const [catalogo, setCatalogo] = useState<Articulo[] | null>(null)
  const [fallo, setFallo] = useState(false)
  const [categoria, setCategoria] = useState<keyof typeof categorias>('todos')
  const [carrito, setCarrito] = useState(carritoGuardado)
  const [viendoPedido, setViendoPedido] = useState(false)

  const cargar = () => {
    setFallo(false)
    leerCatalogo().then(setCatalogo, () => setFallo(true))
  }
  useEffect(cargar, [])
  useEffect(() => {
    document.title = 'Cuyusal · Haz tu pedido'
    return () => { document.title = 'Cuyusal' }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(GUARDADO, JSON.stringify(carrito))
    } catch {
      // Sin almacenamiento disponible, el pedido solo vive mientras la página esté abierta.
    }
  }, [carrito])

  const resumen = resumenDeCarrito(carrito, catalogo ?? [])
  const cambiar = (clave: string, bolsas: number) => setCarrito((c) => ponerCantidad(c, clave, bolsas))
  const productos = [...new Set((catalogo ?? []).map((a) => a.producto_id))]
    .map((id) => catalogo!.filter((a) => a.producto_id === id))
    .filter((opciones) => categoria === 'todos' || opciones[0].tipo === categoria)

  return (
    <div className="min-h-screen pb-24">
      <header className="bg-marino-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <button type="button" onClick={() => setViendoPedido(false)} aria-label="Ir al catálogo">
            <Marca claro className="h-20" />
          </button>
          <Boton onClick={() => setViendoPedido(true)}>Mi pedido ({resumen.bolsas})</Boton>
        </div>
        {!viendoPedido && (
          <div className="mx-auto max-w-6xl px-4 pt-4 pb-10">
            <h1 className="max-w-xl text-4xl leading-tight font-bold sm:text-5xl">
              Sal de mar de <span className="text-mar-300">Colima</span>, directo a tu <span className="text-sol-500">cocina o negocio</span>
            </h1>
            <p className="mt-3 max-w-lg text-sal-200">
              De la Laguna de Cuyutlán. Elige tus productos y envíanos tu pedido: te contactamos para confirmar envío y forma de pago.
            </p>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <p className="mb-5 rounded-lg bg-sol-50 px-3 py-2 text-sm text-sol-700">
          Versión de demostración: los precios son de ejemplo y no se cobra en línea.
        </p>

        {fallo && (
          <div className="text-center">
            <p className="mb-3">No pudimos mostrar el catálogo.</p>
            <Boton onClick={cargar}>Reintentar</Boton>
          </div>
        )}
        {!fallo && !catalogo && <p className="text-piedra-500">Cargando productos…</p>}

        {catalogo && viendoPedido && (
          <Pedido resumen={resumen} cambiar={cambiar} vaciar={() => setCarrito({})} seguirComprando={() => setViendoPedido(false)} recargar={cargar} />
        )}

        {catalogo && !viendoPedido && (
          <>
            <div className="mb-5 flex gap-2 overflow-x-auto" role="group" aria-label="Categorías">
              {(Object.keys(categorias) as (keyof typeof categorias)[]).map((c) => (
                <Boton key={c} className="whitespace-nowrap" variante={categoria === c ? 'primario' : 'secundario'} aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
                  {categorias[c]}
                </Boton>
              ))}
            </div>
            {productos.length === 0 ? <p className="text-piedra-500">Por ahora no hay productos en esta categoría.</p> : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {productos.map((opciones) => (
                  <TarjetaProducto key={opciones[0].producto_id} opciones={opciones} carrito={carrito} cambiar={cambiar} />
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      {!viendoPedido && resumen.bolsas > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t border-sal-200 bg-white p-3 shadow-lg">
          <Boton grande className="mx-auto flex w-full max-w-md justify-between gap-3" onClick={() => setViendoPedido(true)}>
            <span>Ver mi pedido</span><span className="tabular-nums">{pesos(resumen.total)}</span>
          </Boton>
        </div>
      )}

      <footer className="mx-auto max-w-6xl px-4 pt-6 text-sm text-piedra-500">
        Cuyusal es una marca de Fleur de Sel · Cuauhtémoc, Colima ·{' '}
        <a className="text-mar-700 underline" href="https://cuyusal.com" target="_blank" rel="noreferrer">cuyusal.com</a>
      </footer>
    </div>
  )
}

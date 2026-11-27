import { NavLink, Outlet } from 'react-router'
import { Marca } from '../components/Marca.tsx'
import { useDatos } from '../data/DatosContext.tsx'

/** Lo del día a día va arriba, sin categoría; lo demás agrupado. */
const grupos: { titulo?: string; secciones: [ruta: string, nombre: string][] }[] = [
  { secciones: [['/', 'Inicio'], ['/pedidos', 'Pedidos'], ['/maquila', 'Maquila']] },
  { titulo: 'Portal público', secciones: [['/solicitudes', 'Solicitudes'], ['/catalogo', 'Catálogo en línea']] },
  { titulo: 'Producción', secciones: [['/lotes', 'Entradas y lotes'], ['/recetas', 'Recetas y mermas']] },
  { titulo: 'Personal', secciones: [['/pagos', 'Pago semanal'], ['/rendimiento', 'Rendimiento'], ['/tarifas', 'Tarifas']] },
  { titulo: 'Finanzas', secciones: [['/ganancias', 'Ganancia por lote']] },
]

export function LayoutAdmin() {
  const { datos } = useDatos()
  const porRevisar = datos.solicitudes.filter((s) => s.estado === 'nueva').length
  return (
    <div className="min-h-screen lg:flex">
      <nav className="bg-marino-900 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto lg:w-60 lg:shrink-0 lg:flex-col print:hidden">
        <div className="flex items-end gap-3 px-4 py-3 lg:flex-col lg:items-center lg:gap-2">
          <Marca claro className="h-16 lg:h-24" />
          <p className="text-xs text-sal-300">Producción · Prototipo</p>
        </div>
        {/* En celular es una sola fila deslizable; en escritorio, grupos con título. */}
        <div className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:gap-3 lg:overflow-visible">
          {grupos.map((g, n) => (
            <div key={g.titulo ?? 'principal'} className={n > 0 ? 'border-l border-marino-800 pl-1 lg:border-l-0 lg:pl-0' : ''}>
              {g.titulo && (
                <p id={`grupo-${n}`} className="hidden px-3 pb-1 text-[11px] font-semibold tracking-wider text-sal-300/70 uppercase lg:block">{g.titulo}</p>
              )}
              <ul className="flex gap-1 lg:flex-col lg:gap-0.5" aria-labelledby={g.titulo ? `grupo-${n}` : undefined}>
                {g.secciones.map(([ruta, nombre]) => (
                  <li key={ruta}>
                    <NavLink
                      to={ruta}
                      end={ruta === '/'}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap lg:py-1.5 ${isActive ? 'bg-mar-700 text-white' : 'text-sal-200 hover:bg-marino-800'}`
                      }
                    >
                      {nombre}
                      {ruta === '/solicitudes' && porRevisar > 0 && (
                        <span className="ml-2 rounded-full bg-sol-500 px-2 py-0.5 text-xs font-bold text-marino-900">{porRevisar}</span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <NavLink to="/captura" className="mx-4 mb-4 hidden rounded-xl border border-mar-500 px-3 py-2 text-center text-sm font-semibold text-mar-300 hover:bg-marino-800 lg:mt-auto lg:block">
          Abrir captura (celular)
        </NavLink>
        <NavLink to="/captura" className="block border-t border-marino-800 px-5 py-2 text-sm font-semibold text-mar-300 lg:hidden">
          Abrir captura →
        </NavLink>
      </nav>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

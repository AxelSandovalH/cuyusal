import { NavLink, Outlet } from 'react-router'
import { Marca } from '../components/Marca.tsx'

const secciones = [
  ['/', 'Inicio'],
  ['/pagos', 'Pago semanal'],
  ['/tarifas', 'Tarifas'],
  ['/lotes', 'Entradas y lotes'],
  ['/recetas', 'Recetas y mermas'],
  ['/ganancias', 'Ganancia por lote'],
  ['/pedidos', 'Pedidos y maquila'],
  ['/clientes', 'Historial por cliente'],
  ['/rendimiento', 'Rendimiento'],
] as const

export function LayoutAdmin() {
  return (
    <div className="min-h-screen lg:flex">
      <nav className="bg-marino-900 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto lg:w-60 lg:shrink-0 lg:flex-col print:hidden">
        <div className="flex items-end gap-3 px-4 py-3 lg:flex-col lg:items-center lg:gap-2">
          <Marca claro className="h-16 lg:h-28" />
          <p className="text-xs text-sal-300">Producción · Prototipo</p>
        </div>
        <ul className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col">
          {secciones.map(([ruta, nombre]) => (
            <li key={ruta}>
              <NavLink
                to={ruta}
                end={ruta === '/'}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap ${isActive ? 'bg-mar-700 text-white' : 'text-sal-200 hover:bg-marino-800'}`
                }
              >
                {nombre}
              </NavLink>
            </li>
          ))}
        </ul>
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

import { Link, Outlet } from 'react-router'
import { Marca } from '../components/Marca.tsx'

export function LayoutCaptura() {
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between bg-marino-900 px-4 py-3 text-white">
        <Marca claro />
        <Link to="/" className="text-xs text-sal-300 underline">Administración</Link>
      </header>
      <main className="mx-auto max-w-md p-4 pb-10">
        <Outlet />
      </main>
    </div>
  )
}

import { Link } from 'react-router'
import { useDatos } from '../../data/DatosContext.tsx'

export function ElegirTrabajador() {
  const { datos } = useDatos()
  return (
    <>
      <h1 className="text-3xl font-bold">¿Quién eres?</h1>
      <p className="mt-1 text-piedra-500">Toca tu nombre.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {datos.trabajadores.filter((t) => t.activo).map((t) => (
          <li key={t.id}>
            <Link
              to={`/captura/${t.id}`}
              className="flex h-28 flex-col items-center justify-center gap-2 rounded-2xl border border-sal-200 bg-white p-2 text-center active:bg-mar-50"
            >
              <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-mar-700 text-lg font-bold text-white">
                {t.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')}
              </span>
              <span className="text-sm leading-tight font-semibold">{t.nombre}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

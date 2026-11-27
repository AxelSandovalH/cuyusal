import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { cargarDatos } from './cargar.ts'
import { faltaConfiguracion } from './supabase.ts'
import type { Datos } from './tipos.ts'

const Contexto = createContext<{ datos: Datos; recargar: () => Promise<void> } | null>(null)

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)

  const recargar = useCallback(async () => {
    try {
      setDatos(await cargarDatos())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    if (faltaConfiguracion) return
    void recargar()
    // Al volver a la pestaña se ven las capturas hechas desde otros equipos.
    const alEnfocar = () => void recargar()
    window.addEventListener('focus', alEnfocar)
    return () => window.removeEventListener('focus', alEnfocar)
  }, [recargar])

  if (faltaConfiguracion || (error && !datos)) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <h1 className="text-2xl font-bold">No se pudieron cargar los datos</h1>
        <p className="mt-2 text-piedra-700">
          Revisa que la base esté encendida (<code>npm run db:start</code>) y vuelve a intentar.
        </p>
        {error && <p className="mt-2 text-sm text-sol-700">{error}</p>}
        <button className="mt-4 rounded-lg bg-mar-700 px-4 py-2 font-semibold text-white" onClick={() => void recargar()}>
          Reintentar
        </button>
      </div>
    )
  }
  if (!datos) return <p className="p-6 text-piedra-500">Cargando…</p>
  return <Contexto.Provider value={{ datos, recargar }}>{children}</Contexto.Provider>
}

export function useDatos() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useDatos se usa dentro de ProveedorDatos')
  return valor
}

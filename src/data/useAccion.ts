import { useState } from 'react'
import { useDatos } from './DatosContext.tsx'

/** Ejecuta una escritura, recarga los datos y expone el estado para la pantalla. */
export function useAccion() {
  const { recargar } = useDatos()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function ejecutar(accion: () => Promise<unknown>): Promise<boolean> {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      await recargar()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setOcupado(false)
    }
  }

  return { ejecutar, ocupado, error }
}

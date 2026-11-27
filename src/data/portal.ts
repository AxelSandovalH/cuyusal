// Acceso a datos del portal público. Solo estas dos funciones: el portal no lee
// ninguna tabla, para no exponer costos, clientes ni personal.
import { supabase } from './supabase.ts'

export interface Articulo {
  producto_id: number
  producto: string
  tipo: 'grano' | 'flor' | 'sabor'
  presentacion_id: number
  presentacion: string
  gramos: number
  precio_bolsa: number
}

export interface Contacto {
  nombre: string
  empresa: string
  telefono: string
  correo: string
  ciudad: string
  notas: string
}

export async function leerCatalogo(): Promise<Articulo[]> {
  const { data, error } = await supabase.rpc('catalogo_portal')
  if (error) throw new Error(error.message)
  return data as Articulo[]
}

/** Envía la solicitud y devuelve su folio. */
export async function enviarSolicitud(
  c: Contacto,
  lineas: { producto_id: number; presentacion_id: number; bolsas: number }[],
): Promise<string> {
  const { data, error } = await supabase.rpc('enviar_solicitud', {
    p_nombre: c.nombre, p_empresa: c.empresa, p_telefono: c.telefono, p_correo: c.correo,
    p_ciudad: c.ciudad, p_notas: c.notas, p_lineas: lineas,
  })
  if (error) {
    // Las reglas de la tabla responden en inglés; se traducen a algo útil.
    if (error.code === '23514') throw new Error('Revisa tus datos: nombre, teléfono de 10 dígitos, correo y ciudad.')
    throw new Error(error.message)
  }
  return data as string
}

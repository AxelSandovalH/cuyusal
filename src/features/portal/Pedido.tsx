import { useState } from 'react'
import { Boton, Campo, claseCampo, MensajeError, Tarjeta } from '../../components/ui.tsx'
import { type Contacto, enviarSolicitud } from '../../data/portal.ts'
import { llave, resumenDeCarrito } from '../../domain/carrito.ts'
import { kg, numero, pesos } from '../../domain/formato.ts'
import { Cantidad } from './Cantidad.tsx'

const vacio: Contacto = { nombre: '', empresa: '', telefono: '', correo: '', ciudad: '', notas: '' }

interface Props {
  resumen: ReturnType<typeof resumenDeCarrito>
  cambiar: (clave: string, bolsas: number) => void
  vaciar: () => void
  seguirComprando: () => void
  recargar: () => void
}

export function Pedido({ resumen, cambiar, vaciar, seguirComprando, recargar }: Props) {
  const [contacto, setContacto] = useState(vacio)
  const [acepta, setAcepta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [folio, setFolio] = useState<string | null>(null)

  const campo = (nombre: keyof Contacto) => ({
    className: claseCampo,
    value: contacto[nombre],
    onChange: (e: { target: { value: string } }) => setContacto({ ...contacto, [nombre]: e.target.value }),
  })

  if (folio) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="rounded-2xl bg-hoja-50 p-8 text-hoja-700">
          <p aria-hidden className="text-5xl">✓</p>
          <h2 className="text-3xl font-bold">¡Recibimos tu pedido!</h2>
          <p className="mt-2">Tu número es <strong>{folio}</strong>.</p>
          <p className="mt-2 text-sm">Te contactaremos para confirmar existencia, envío y forma de pago. Todavía no se ha cobrado nada.</p>
        </div>
        <Boton grande onClick={seguirComprando}>Volver al catálogo</Boton>
      </div>
    )
  }

  if (resumen.lineas.length === 0) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-piedra-500">Tu pedido está vacío.</p>
        <Boton grande onClick={seguirComprando}>Ver productos</Boton>
      </div>
    )
  }

  const enviar = async () => {
    setEnviando(true)
    setError(null)
    try {
      const nuevo = await enviarSolicitud(
        contacto,
        resumen.lineas.map((l) => ({ producto_id: l.articulo.producto_id, presentacion_id: l.articulo.presentacion_id, bolsas: l.bolsas })),
      )
      setFolio(nuevo)
      vaciar()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      recargar()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Tarjeta titulo="Tu pedido" acciones={<Boton variante="texto" onClick={seguirComprando}>Seguir comprando</Boton>}>
        <ul className="divide-y divide-sal-200">
          {resumen.lineas.map((l) => {
            const nombre = `${l.articulo.producto} ${l.articulo.presentacion}`
            return (
              <li key={llave(l.articulo)} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{nombre}</p>
                  <p className="text-sm text-piedra-500">{pesos(l.articulo.precio_bolsa)} por bolsa</p>
                </div>
                <Cantidad valor={l.bolsas} nombre={nombre} onCambiar={(n) => cambiar(llave(l.articulo), n)} />
                <p className="min-w-24 text-right font-semibold tabular-nums">{pesos(l.importe)}</p>
              </li>
            )
          })}
        </ul>
        <div className="mt-2 flex items-baseline justify-between border-t-2 border-marino-900 pt-3">
          <p className="text-sm text-piedra-500">{numero(resumen.bolsas)} bolsas · {kg(resumen.kg)}</p>
          <p className="text-2xl font-bold tabular-nums">{pesos(resumen.total)}</p>
        </div>
        <p className="mt-1 text-right text-xs text-piedra-500">Sin envío. Precio sujeto a confirmación.</p>
      </Tarjeta>

      <Tarjeta titulo="Tus datos">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
          <Campo etiqueta="Nombre *"><input required minLength={2} maxLength={120} autoComplete="name" {...campo('nombre')} /></Campo>
          <Campo etiqueta="Negocio o empresa"><input maxLength={120} autoComplete="organization" {...campo('empresa')} /></Campo>
          <Campo etiqueta="Teléfono o WhatsApp *"><input required type="tel" autoComplete="tel" pattern="(\D*\d){10,15}\D*" title="Al menos 10 dígitos" {...campo('telefono')} /></Campo>
          <Campo etiqueta="Correo"><input type="email" maxLength={160} autoComplete="email" {...campo('correo')} /></Campo>
          <div className="sm:col-span-2">
            <Campo etiqueta="Ciudad de entrega *"><input required minLength={2} maxLength={120} autoComplete="address-level2" {...campo('ciudad')} /></Campo>
          </div>
          <div className="sm:col-span-2">
            <Campo etiqueta="Comentarios"><textarea rows={3} maxLength={1000} {...campo('notas')} className={`${claseCampo} py-2`} /></Campo>
          </div>
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input type="checkbox" required checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-1 size-4" />
            <span>Acepto que usen mis datos para atender este pedido.</span>
          </label>
          <div className="space-y-2 sm:col-span-2">
            <MensajeError>{error}</MensajeError>
            <Boton grande type="submit" className="w-full" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar pedido'}</Boton>
          </div>
        </form>
      </Tarjeta>
    </div>
  )
}

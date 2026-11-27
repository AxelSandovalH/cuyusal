import { useState } from 'react'
import { Link } from 'react-router'
import { Boton, BotonConfirmar, Campo, claseCampo, Etiqueta, MensajeError, Pagina, Tarjeta } from '../../components/ui.tsx'
import { aceptarSolicitud, rechazarSolicitud } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Solicitud } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy, sumarDias } from '../../domain/fechas.ts'
import { numero, pesos, porId, sumar } from '../../domain/formato.ts'
import { rutaDePedido } from '../pedidos/modulos.ts'

function TarjetaSolicitud({ s }: { s: Solicitud }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  // Si ya hay un cliente con ese nombre, se propone; si no, se crea uno nuevo.
  const igual = datos.clientes.find((c) => c.nombre.trim().toLowerCase() === (s.empresa ?? s.nombre).trim().toLowerCase())
  const [cliente, setCliente] = useState(igual ? String(igual.id) : '')
  const [entrega, setEntrega] = useState(sumarDias(hoy(), 7))
  const lineas = datos.solicitud_lineas.filter((l) => l.solicitud_id === s.id)
  const pedido = datos.pedidos.find((p) => p.id === s.pedido_id)

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-sal-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{s.folio}</h3>
        <Etiqueta tono={s.estado === 'nueva' ? 'sol' : s.estado === 'aceptada' ? 'verde' : 'gris'}>
          {s.estado === 'nueva' ? 'Por revisar' : s.estado === 'aceptada' ? 'Aceptada' : 'Rechazada'}
        </Etiqueta>
      </div>
      <div className="text-sm">
        <p className="font-semibold">{s.empresa ?? s.nombre}</p>
        <p className="text-piedra-500">
          {s.empresa && `${s.nombre} · `}{s.ciudad} · {fechaCorta(hoy(new Date(s.creado_en)))}
        </p>
        <p><a className="text-mar-700 underline" href={`tel:${s.telefono.replace(/[^\d+]/g, '')}`}>{s.telefono}</a>{s.correo && ` · ${s.correo}`}</p>
        {s.notas && <p className="mt-1 rounded-lg bg-sal-100 px-2 py-1 break-words">{s.notas}</p>}
      </div>
      <ul className="text-sm">
        {lineas.map((l) => (
          <li key={`${l.producto_id}-${l.presentacion_id}`}>
            {numero(l.bolsas)} × {porId(datos.productos, l.producto_id).nombre} {porId(datos.presentaciones, l.presentacion_id).nombre}
          </li>
        ))}
      </ul>
      <p className="mt-auto border-t border-sal-200 pt-2 text-right text-lg font-semibold tabular-nums">
        {pesos(sumar(lineas, (l) => l.bolsas * l.precio_bolsa))}
      </p>

      {s.estado === 'nueva' && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            void ejecutar(() => aceptarSolicitud(s.id, cliente ? Number(cliente) : null, entrega))
          }}
        >
          <Campo etiqueta="Registrar a nombre de">
            <select className={claseCampo} value={cliente} onChange={(e) => setCliente(e.target.value)}>
              <option value="">Cliente nuevo: {s.empresa ?? s.nombre}</option>
              {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Fecha de entrega">
            <input type="date" required min={hoy()} className={claseCampo} value={entrega} onChange={(e) => setEntrega(e.target.value)} />
          </Campo>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Boton type="submit" disabled={ocupado}>Crear pedido</Boton>
            <BotonConfirmar texto="Rechazar" confirmar="Sí, rechazar" onConfirmar={() => void ejecutar(() => rechazarSolicitud(s.id))} />
          </div>
        </form>
      )}
      {pedido && <Link className="text-sm font-semibold text-mar-700 underline" to={rutaDePedido(pedido)}>Ver {pedido.folio} →</Link>}
      <MensajeError>{error}</MensajeError>
    </li>
  )
}

export function Solicitudes() {
  const { datos } = useDatos()
  const recientes = [...datos.solicitudes].reverse()
  const grupos = [
    { titulo: 'Por revisar', lista: recientes.filter((s) => s.estado === 'nueva'), vacio: 'No hay solicitudes pendientes.' },
    { titulo: 'Atendidas', lista: recientes.filter((s) => s.estado !== 'nueva'), vacio: 'Todavía no se atiende ninguna.' },
  ]
  return (
    <Pagina
      titulo="Solicitudes del portal"
      descripcion="Lo que piden desde el portal público. Confirma con el cliente y conviértelo en pedido."
      acciones={<a className="text-sm font-semibold text-mar-700 underline" href="/tienda" target="_blank" rel="noreferrer">Abrir portal público ↗</a>}
    >
      {grupos.map((g) => (
        <section key={g.titulo} className="space-y-3">
          <h2 className="text-xl font-bold">{g.titulo} <span className="text-piedra-500">({g.lista.length})</span></h2>
          {g.lista.length === 0 ? <p className="text-sm text-piedra-500">{g.vacio}</p> : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {g.lista.map((s) => <TarjetaSolicitud key={s.id} s={s} />)}
            </ul>
          )}
        </section>
      ))}
      <Tarjeta>
        <p className="text-sm text-piedra-500">Las solicitudes nuevas aparecen al volver a esta pestaña o recargarla. Todavía no se envían avisos por correo ni WhatsApp.</p>
      </Tarjeta>
    </Pagina>
  )
}

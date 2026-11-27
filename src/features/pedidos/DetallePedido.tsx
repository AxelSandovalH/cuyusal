import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { EstadoDePedido } from '../../components/EtiquetaEstado.tsx'
import { Avance, Boton, BotonConfirmar, Campo, claseCampo, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { crearTarima, enviarTarima } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Id, Pedido } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { kg, numero, porId, sumar } from '../../domain/formato.ts'
import { inventarioDeLote, kgDeBolsas } from '../../domain/inventario.ts'
import { avanceDePedido, estadoDePedido } from '../../domain/pedidos.ts'
import { modulos, rutaDeCliente, rutaDePedido } from './modulos.ts'

const KG_MAXIMOS = 1000

function NuevaTarima({ pedidoId }: { pedidoId: Id }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [bolsas, setBolsas] = useState<Record<string, string>>({})

  // Cada opción es una combinación (producto del pedido, lote con bolsas sueltas).
  const opciones = avanceDePedido(datos, pedidoId).flatMap((a) =>
    datos.lotes
      .filter((l) => l.producto_id === a.linea.producto_id)
      .flatMap((lote) => {
        const x = inventarioDeLote(datos, lote.id).find((x) => x.presentacion.id === a.linea.presentacion_id)
        const maximo = Math.min(x?.sinTarima ?? 0, a.linea.bolsas - a.emplayadas)
        return maximo > 0 ? [{ clave: `${a.linea.id}-${lote.id}`, linea: a.linea, lote, libres: x!.sinTarima, maximo }] : []
      }),
  )
  const elegidas = opciones.map((o) => ({ ...o, cantidad: Number(bolsas[o.clave] || 0) })).filter((o) => o.cantidad > 0)
  const peso = sumar(elegidas, (o) => kgDeBolsas(datos, o.linea.presentacion_id, o.cantidad))

  if (opciones.length === 0) return <p className="text-sm text-piedra-500">No hay bolsas envasadas disponibles para este pedido.</p>

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() =>
          crearTarima(pedidoId, hoy(), elegidas.map((o) => ({ lote_id: o.lote.id, pedido_linea_id: o.linea.id, bolsas: o.cantidad }))),
        ).then((ok) => ok && setBolsas({}))
      }}
    >
      {opciones.map((o) => {
        const presentacion = porId(datos.presentaciones, o.linea.presentacion_id)
        // Lo que cabe: lo disponible sin pasar de 1,000 kg.
        const sugerido = Math.min(o.maximo, Math.floor((KG_MAXIMOS * 1000) / presentacion.gramos))
        return (
          <div key={o.clave} className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_auto]">
            <p className="pb-2 text-sm">
              <strong>{o.lote.folio}</strong> · {porId(datos.productos, o.linea.producto_id).nombre} · {presentacion.nombre}
              <span className="block text-piedra-500">{numero(o.libres)} bolsas sueltas</span>
            </p>
            <Campo etiqueta="Bolsas en la tarima">
              <input type="number" min="0" step="1" max={o.maximo} className={claseCampo} value={bolsas[o.clave] ?? ''} onChange={(e) => setBolsas({ ...bolsas, [o.clave]: e.target.value })} />
            </Campo>
            <Boton variante="secundario" onClick={() => setBolsas({ ...bolsas, [o.clave]: String(sugerido) })}>Usar {numero(sugerido)}</Boton>
          </div>
        )
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Boton type="submit" disabled={ocupado || elegidas.length === 0 || peso > KG_MAXIMOS}>Armar tarima</Boton>
        <span className={`text-sm ${peso > KG_MAXIMOS ? 'font-semibold text-sol-700' : 'text-piedra-500'}`}>{kg(peso)} de {kg(KG_MAXIMOS)} máximo</span>
      </div>
      <MensajeError>{error}</MensajeError>
    </form>
  )
}

export function DetallePedido({ tipo }: { tipo: Pedido['tipo'] }) {
  const { datos } = useDatos()
  const id = Number(useParams().id)
  const { ejecutar, error } = useAccion()
  const pedido = datos.pedidos.find((p) => p.id === id)
  if (!pedido) return <p>No existe. <Link className="underline" to={modulos[tipo].ruta}>Ver clientes</Link></p>
  // Si el enlace es del otro módulo, se manda al que corresponde.
  if (pedido.tipo !== tipo) return <Navigate to={rutaDePedido(pedido)} replace />
  const cliente = porId(datos.clientes, pedido.cliente_id)
  const tarimas = datos.tarimas.filter((t) => t.pedido_id === id)

  return (
    <div className="space-y-3">
      <Link to={rutaDeCliente(cliente.id, tipo)} className="text-sm font-semibold text-mar-700 underline">← {cliente.nombre}</Link>
      <Pagina
        titulo={`${pedido.folio} · ${cliente.nombre}`}
        descripcion={`${pedido.tipo === 'maquila' ? 'Maquila' : 'Venta'} · pedido el ${fechaCorta(pedido.fecha)} · entrega ${fechaCorta(pedido.fecha_compromiso)}`}
        acciones={<EstadoDePedido estado={estadoDePedido(datos, id)} />}
      >
        <Tarjeta titulo="Avance">
          <Tabla columnas={['Producto', 'Tamaño', 'Pedidas', 'Envasadas', 'En tarima', 'Enviadas']}>
            {avanceDePedido(datos, id).map((a) => (
              <tr key={a.linea.id}>
                <td className="font-semibold">{porId(datos.productos, a.linea.producto_id).nombre}</td>
                <td>{porId(datos.presentaciones, a.linea.presentacion_id).nombre}</td>
                <td className="tabular-nums">{numero(a.linea.bolsas)}</td>
                {[a.envasadas, a.emplayadas, a.enviadas].map((v, i) => (
                  <td key={i}><span className="tabular-nums">{numero(v)}</span><Avance valor={v} total={a.linea.bolsas} /></td>
                ))}
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
        <Tarjeta titulo="Tarimas">
          <MensajeError>{error}</MensajeError>
          {tarimas.length === 0 ? <p className="text-sm text-piedra-500">Sin tarimas todavía.</p> : (
            <Tabla columnas={['Tarima', 'Contenido', 'Peso', 'Emplayada', 'Envío']}>
              {tarimas.map((t) => {
                const contenido = datos.tarima_contenido.filter((c) => c.tarima_id === t.id)
                const lineas = contenido.map((c) => ({ c, linea: porId(datos.pedido_lineas, c.pedido_linea_id) }))
                return (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.folio}</td>
                    <td>
                      {lineas.map(({ c, linea }) => (
                        <p key={`${c.lote_id}-${linea.id}`}>
                          {numero(c.bolsas)} × {porId(datos.presentaciones, linea.presentacion_id).nombre} de{' '}
                          <Link className="text-mar-700 underline" to={`/lotes/${c.lote_id}`}>{porId(datos.lotes, c.lote_id).folio}</Link>
                        </p>
                      ))}
                    </td>
                    <td className="tabular-nums">{kg(sumar(lineas, ({ c, linea }) => kgDeBolsas(datos, linea.presentacion_id, c.bolsas)))}</td>
                    <td>{fechaCorta(t.fecha_emplaye)}</td>
                    <td>
                      {t.fecha_envio ? `Enviada ${fechaCorta(t.fecha_envio)}` : (
                        <BotonConfirmar texto="Marcar enviada" confirmar="Sí, ya salió" onConfirmar={() => void ejecutar(() => enviarTarima(t.id, hoy()))} />
                      )}
                    </td>
                  </tr>
                )
              })}
            </Tabla>
          )}
        </Tarjeta>
        <Tarjeta titulo="Armar tarima"><NuevaTarima pedidoId={id} /></Tarjeta>
      </Pagina>
    </div>
  )
}

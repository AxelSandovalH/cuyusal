import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router'
import { EstadoLote } from '../../components/EtiquetaEstado.tsx'
import { Boton, BotonConfirmar, Campo, Cifra, claseCampo, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { cambiarEstadoLote, registrarPesoSeco } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Lote } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { cantidadConUnidad, kg, numero, porcentaje, porId, sumar } from '../../domain/formato.ts'
import { balanceDeLote, inventarioDeLote } from '../../domain/inventario.ts'
import { calcularIngredientes } from '../../domain/mermas.ts'
import { destinoDeLote, kgHumedos, mermaSecadoPct, origenDeLote } from '../../domain/trazabilidad.ts'
import { rutaDeCliente } from '../pedidos/modulos.ts'
import { Ganancia } from './Ganancia.tsx'
import { IngredientesDeLote } from './Ingredientes.tsx'
import { InsumosDeLote } from './Insumos.tsx'
import { MermasDeLote } from './Mermas.tsx'

function PesoSeco({ lote }: { lote: Lote }) {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const [peso, setPeso] = useState('')
  const receta = datos.recetas.find((r) => r.producto_id === lote.producto_id)
  const ingredientes = calcularIngredientes(
    datos.receta_ingredientes.filter((i) => i.receta_id === receta?.id),
    Number(peso) || 0,
  )
  return (
    <Tarjeta titulo="Registrar peso seco (primer pesaje)">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void ejecutar(() =>
            registrarPesoSeco(lote.id, Number(peso), hoy(), ingredientes.map(({ kg_a_comprar: _, ...i }) => i)),
          )
        }}
      >
        <Campo etiqueta="Kilos ya secos y limpios">
          <input type="number" min="1" step="0.01" max={kgHumedos(datos, lote.id)} required className={claseCampo} value={peso} onChange={(e) => setPeso(e.target.value)} />
        </Campo>
        <Boton type="submit" disabled={ocupado}>Guardar peso</Boton>
      </form>
      {receta && Number(peso) > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-sm font-semibold">Ingredientes para este lote (receta {receta.nombre})</p>
          <ul className="text-sm">
            {ingredientes.map((i) => (
              <li key={i.ingrediente_id}>
                {porId(datos.ingredientes, i.ingrediente_id).nombre}: {kg(i.kg_requerido)} limpios → <strong>comprar {kg(i.kg_a_comprar)}</strong> (merma {porcentaje(i.merma_esperada_pct)})
              </li>
            ))}
          </ul>
        </div>
      )}
      <MensajeError>{error}</MensajeError>
    </Tarjeta>
  )
}

function Eslabon({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex-1 rounded-xl border border-sal-200 bg-sal-50 p-3">
      <p className="mb-2 text-xs font-semibold tracking-wide text-piedra-500 uppercase">{titulo}</p>
      <ul className="space-y-2 text-sm">{children}</ul>
    </div>
  )
}

export function DetalleLote() {
  const { datos } = useDatos()
  const id = Number(useParams().id)
  const { ejecutar, error } = useAccion()
  const lote = datos.lotes.find((l) => l.id === id)
  if (!lote) return <p>Ese lote no existe. <Link className="underline" to="/lotes">Ver lotes</Link></p>

  const origen = origenDeLote(datos, id)
  const destino = destinoDeLote(datos, id)
  const merma = mermaSecadoPct(datos, id)
  const balance = balanceDeLote(datos, id)
  const inventario = inventarioDeLote(datos, id)
  const clientes = [...new Set(destino.map((d) => d.cliente.id))]
  const ingredientes = datos.lote_ingredientes.filter((i) => i.lote_id === id)

  // Quién trabajó este lote y cuánto hizo en cada actividad.
  const trabajo = new Map<string, { trabajador: number; actividad: number; cantidad: number }>()
  for (const r of datos.registros_produccion.filter((r) => r.lote_id === id && !r.anulado)) {
    const clave = `${r.actividad_id}-${r.trabajador_id}`
    const fila = trabajo.get(clave) ?? { trabajador: r.trabajador_id, actividad: r.actividad_id, cantidad: 0 }
    fila.cantidad += r.cantidad
    trabajo.set(clave, fila)
  }

  return (
    <Pagina
      titulo={`${lote.folio} · ${porId(datos.productos, lote.producto_id).nombre}`}
      descripcion={`Extendido el ${fechaCorta(lote.fecha_inicio)}${lote.fecha_pesaje ? ` · pesado el ${fechaCorta(lote.fecha_pesaje)}` : ''}`}
      acciones={
        <div className="flex items-center gap-3">
          <EstadoLote estado={lote.estado} />
          {lote.estado === 'envasado' && <BotonConfirmar texto="Cerrar lote" confirmar="Sí, cerrar" onConfirmar={() => void ejecutar(() => cambiarEstadoLote(id, 'cerrado'))} />}
          {lote.estado === 'cerrado' && <Boton variante="texto" onClick={() => void ejecutar(() => cambiarEstadoLote(id, 'envasado'))}>Reabrir</Boton>}
        </div>
      }
    >
      <MensajeError>{error}</MensajeError>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Peso húmedo (nominal)" valor={kg(kgHumedos(datos, id))} />
        <Cifra etiqueta="Peso seco" valor={lote.peso_seco_kg === null ? 'Pendiente' : kg(lote.peso_seco_kg)} detalle={merma === null ? undefined : `Merma de secado ${porcentaje(merma)}`} />
        <Cifra etiqueta="Envasado" valor={kg(balance.envasados)} detalle={balance.utiles ? `de ${kg(balance.utiles)} disponibles` : undefined} />
        <Cifra etiqueta="Por envasar" valor={kg(balance.porEnvasar)} detalle={ingredientes.some((i) => i.kg_limpio) ? 'Incluye ingredientes' : undefined} />
      </div>

      {lote.estado === 'secado' && <PesoSeco lote={lote} />}

      <Tarjeta titulo="Trazabilidad">
        <div className="flex flex-col gap-2 lg:flex-row">
          <Eslabon titulo="1 · Entrada">
            {origen.map((o) => (
              <li key={o.entrada.id}>
                <strong>{o.entrada.folio}</strong> · {o.sacos} sacos
                <span className="block text-piedra-500">{fechaCorta(o.entrada.fecha)} · {o.entrada.proveedor ?? 'Producción propia'}</span>
              </li>
            ))}
          </Eslabon>
          <Eslabon titulo="2 · Lote">
            <li><strong>{lote.folio}</strong><span className="block text-piedra-500">{numero(sumar(origen, (o) => o.sacos))} sacos extendidos</span></li>
          </Eslabon>
          <Eslabon titulo="3 · Tarimas">
            {destino.length === 0 && <li className="text-piedra-500">Aún sin tarimas</li>}
            {destino.map((d) => (
              <li key={`${d.tarima.id}-${d.presentacion.id}`}>
                <strong>{d.tarima.folio}</strong> · {numero(d.bolsas)} × {d.presentacion.nombre}
                <span className="block text-piedra-500">{d.tarima.fecha_envio ? `Enviada ${fechaCorta(d.tarima.fecha_envio)}` : 'En bodega'}</span>
              </li>
            ))}
          </Eslabon>
          <Eslabon titulo="4 · Cliente">
            {clientes.length === 0 && <li className="text-piedra-500">Sin destino todavía</li>}
            {clientes.map((c) => {
              const suyas = destino.filter((d) => d.cliente.id === c)
              return (
                <li key={c}>
                  <Link to={rutaDeCliente(c, suyas[0].pedido.tipo)} className="font-semibold text-mar-700 underline">{suyas[0].cliente.nombre}</Link>
                  <span className="block text-piedra-500">
                    {[...new Set(suyas.map((d) => d.pedido.folio))].join(', ')} · {cantidadConUnidad(sumar(suyas, (d) => d.bolsas), 'bolsa')}
                  </span>
                </li>
              )
            })}
          </Eslabon>
        </div>
      </Tarjeta>

      {ingredientes.length > 0 && <Tarjeta titulo="Ingredientes y merma"><IngredientesDeLote loteId={id} /></Tarjeta>}

      <Ganancia loteId={id} />
      <Tarjeta titulo="Insumos usados"><InsumosDeLote loteId={id} /></Tarjeta>
      <Tarjeta titulo="Registro de merma"><MermasDeLote lote={lote} /></Tarjeta>

      <Tarjeta titulo="Producto terminado">
        {inventario.length === 0 ? <p className="text-sm text-piedra-500">Todavía no se envasa.</p> : (
          <Tabla columnas={['Tamaño', 'Envasadas', 'En tarima', 'Enviadas', 'Sueltas en bodega']}>
            {inventario.map((x) => (
              <tr key={x.presentacion.id}>
                <td className="font-semibold">{x.presentacion.nombre}</td>
                <td className="tabular-nums">{numero(x.envasadas)}</td>
                <td className="tabular-nums">{numero(x.emplayadas)}</td>
                <td className="tabular-nums">{numero(x.enviadas)}</td>
                <td className="tabular-nums">{numero(x.sinTarima)}</td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>

      <Tarjeta titulo="Quién trabajó este lote">
        <Tabla columnas={['Actividad', 'Persona', 'Cantidad']}>
          {[...trabajo.values()].sort((a, b) => a.actividad - b.actividad || b.cantidad - a.cantidad).map((f) => (
            <tr key={`${f.actividad}-${f.trabajador}`}>
              <td>{porId(datos.actividades, f.actividad).nombre}</td>
              <td>{porId(datos.trabajadores, f.trabajador).nombre}</td>
              <td className="tabular-nums">{cantidadConUnidad(f.cantidad, porId(datos.actividades, f.actividad).unidad)}</td>
            </tr>
          ))}
        </Tabla>
      </Tarjeta>
    </Pagina>
  )
}

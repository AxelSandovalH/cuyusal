import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Boton, MensajeError } from '../../components/ui.tsx'
import { guardarRegistro } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Actividad, Id } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { tarifaVigente } from '../../domain/destajo.ts'
import { hoy } from '../../domain/fechas.ts'
import { cantidadConUnidad, kg, pesos, porId } from '../../domain/formato.ts'
import { balanceDeLote } from '../../domain/inventario.ts'
import { avanceDePedido } from '../../domain/pedidos.ts'
import { origenDeLote } from '../../domain/trazabilidad.ts'

/** Lo que se va eligiendo en cada paso. `linea: null` = envasado sin pedido. */
interface Seleccion {
  actividad?: Actividad
  linea?: Id | null
  producto?: Id
  presentacion?: Id
  lote?: Id
}

const atajos = { saco: [1, 5, 10], kg: [10, 50, 100], bolsa: [10, 50, 100], tarima: [1] }
const preguntas = { saco: '¿Cuántos sacos?', kg: '¿Cuántos kilos?', bolsa: '¿Cuántas bolsas?', tarima: '¿Cuántas tarimas?' }

function Opcion({ titulo, detalle, onClick }: { titulo: ReactNode; detalle?: ReactNode; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="min-h-20 w-full rounded-2xl border border-sal-200 bg-white p-4 text-left active:bg-mar-50">
        <span className="block text-lg font-bold">{titulo}</span>
        {detalle && <span className="block text-sm text-piedra-500">{detalle}</span>}
      </button>
    </li>
  )
}

export function NuevoRegistro() {
  const { datos } = useDatos()
  const trabajadorId = Number(useParams().trabajadorId)
  const [pasos, setPasos] = useState<Seleccion[]>([{}])
  const [texto, setTexto] = useState('')
  const [guardado, setGuardado] = useState<string | null>(null)
  const { ejecutar, ocupado, error } = useAccion()

  const sel = pasos[pasos.length - 1]
  const elegir = (cambio: Seleccion) => { setPasos([...pasos, { ...sel, ...cambio }]); setTexto('') }
  const regresar = () => { setPasos(pasos.slice(0, -1)); setTexto('') }

  if (guardado) {
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-2xl bg-hoja-50 p-6 text-hoja-700">
          <p aria-hidden className="text-5xl">✓</p>
          <h1 className="text-2xl font-bold">Guardado</h1>
          <p className="mt-1">{guardado}</p>
        </div>
        <Boton grande className="w-full" onClick={() => { setGuardado(null); setPasos([{}]); setTexto('') }}>
          Registrar otro
        </Boton>
        <Link to={`/captura/${trabajadorId}`} className="flex min-h-14 items-center justify-center rounded-xl border border-sal-300 bg-white text-lg font-semibold">
          Ver mi semana
        </Link>
      </div>
    )
  }

  const { actividad, linea, presentacion, lote } = sel
  const envasa = actividad?.suma_inventario

  /** Lotes donde se puede hacer la actividad elegida, los más nuevos primero. */
  const lotes = datos.lotes
    .filter((l) => {
      if (!actividad) return false
      if (envasa) return l.estado === 'envasado' && l.producto_id === sel.producto && balanceDeLote(datos, l.id).porEnvasar > 0
      if (actividad.unidad === 'saco') return l.estado === 'secado'
      if (actividad.unidad === 'tarima') return l.estado === 'envasado'
      return l.estado !== 'cerrado'
    })
    .reverse()

  const nombreProducto = (id: Id) => porId(datos.productos, id).nombre

  let titulo = '¿Qué hiciste?'
  let contenido: ReactNode

  if (!actividad) {
    contenido = datos.actividades.map((a) => (
      <Opcion key={a.id} titulo={a.nombre} detalle={`Se cuenta por ${a.unidad === 'kg' ? 'kilo' : a.unidad}`} onClick={() => elegir({ actividad: a })} />
    ))
  } else if (envasa && linea === undefined) {
    titulo = '¿Para qué pedido?'
    const abiertas = datos.pedidos.flatMap((p) =>
      avanceDePedido(datos, p.id)
        .filter((a) => a.envasadas < a.linea.bolsas && a.emplayadas < a.linea.bolsas)
        .map((a) => ({ pedido: p, ...a })),
    )
    abiertas.sort((a, b) => a.pedido.fecha_compromiso.localeCompare(b.pedido.fecha_compromiso))
    contenido = (
      <>
        {abiertas.map((a) => (
          <Opcion
            key={a.linea.id}
            titulo={`${nombreProducto(a.linea.producto_id)} · ${porId(datos.presentaciones, a.linea.presentacion_id).nombre}`}
            detalle={`${porId(datos.clientes, a.pedido.cliente_id).nombre} · faltan ${cantidadConUnidad(a.linea.bolsas - a.envasadas, 'bolsa')}`}
            onClick={() => elegir({ linea: a.linea.id, producto: a.linea.producto_id, presentacion: a.linea.presentacion_id })}
          />
        ))}
        <Opcion titulo="Sin pedido" detalle="Para tener en bodega" onClick={() => elegir({ linea: null })} />
      </>
    )
  } else if (envasa && !sel.producto) {
    titulo = '¿Qué producto?'
    contenido = datos.productos.map((p) => <Opcion key={p.id} titulo={p.nombre} onClick={() => elegir({ producto: p.id })} />)
  } else if (envasa && !presentacion) {
    titulo = '¿Qué tamaño?'
    contenido = datos.presentaciones.map((p) => <Opcion key={p.id} titulo={p.nombre} onClick={() => elegir({ presentacion: p.id })} />)
  } else if (!lote) {
    titulo = '¿De qué lote?'
    contenido = lotes.length ? (
      lotes.map((l, i) => (
        <Opcion
          key={l.id}
          titulo={<>{l.folio} {i === 0 && <span className="ml-1 rounded-full bg-mar-50 px-2 py-0.5 text-xs text-mar-800">Sugerido</span>}</>}
          detalle={
            envasa
              ? `Quedan ${kg(balanceDeLote(datos, l.id).porEnvasar)} por envasar`
              : `${nombreProducto(l.producto_id)} · entrada ${origenDeLote(datos, l.id).map((o) => o.entrada.folio).join(', ')}`
          }
          onClick={() => elegir({ lote: l.id })}
        />
      ))
    ) : (
      <li className="rounded-2xl bg-sol-50 p-4 text-sol-700">No hay un lote disponible para esto. Avisa a tu encargada o encargado.</li>
    )
  } else {
    titulo = preguntas[actividad.unidad]
    const fecha = hoy()
    const productoId = porId(datos.lotes, lote).producto_id
    const tarifa = tarifaVigente(datos.tarifas, { actividad_id: actividad.id, producto_id: productoId, presentacion_id: presentacion ?? null }, fecha)
    const cantidad = Number(texto)
    const entero = actividad.unidad !== 'kg'
    const valida = cantidad > 0 && (!entero || Number.isInteger(cantidad))
    const resumen = [actividad.nombre, nombreProducto(productoId), presentacion && porId(datos.presentaciones, presentacion).nombre, porId(datos.lotes, lote).folio]
      .filter(Boolean)
      .join(' · ')

    const guardar = async () => {
      const ok = await ejecutar(() =>
        guardarRegistro({
          fecha, trabajador_id: trabajadorId, actividad_id: actividad.id, lote_id: lote,
          presentacion_id: presentacion ?? null, pedido_linea_id: linea ?? null,
          cantidad, tarifa_aplicada: tarifa!.monto,
        }),
      )
      if (ok) setGuardado(`${cantidadConUnidad(cantidad, actividad.unidad)} · ${pesos(Math.round(cantidad * tarifa!.monto * 100) / 100)}`)
    }

    contenido = (
      <li className="space-y-4">
        <p className="text-piedra-500">{resumen}</p>
        <input
          aria-label={titulo}
          inputMode={entero ? 'numeric' : 'decimal'}
          value={texto}
          placeholder="0"
          onChange={(e) => setTexto(e.target.value.replace(',', '.').replace(/[^0-9.]/g, ''))}
          className="w-full rounded-2xl border-2 border-mar-500 bg-white py-4 text-center text-5xl font-semibold tabular-nums"
        />
        <div className="grid grid-cols-4 gap-2">
          {atajos[actividad.unidad].map((n) => (
            <Boton key={n} grande variante="secundario" onClick={() => setTexto((t) => String((Number(t) || 0) + n))}>+{n}</Boton>
          ))}
          <Boton grande variante="secundario" onClick={() => setTexto('')}>Borrar</Boton>
        </div>
        {tarifa ? (
          <p className="text-center text-lg">
            Ganas <strong className="tabular-nums">{pesos(valida ? Math.round(cantidad * tarifa.monto * 100) / 100 : 0)}</strong>
            <span className="block text-sm text-piedra-500">{pesos(tarifa.monto)} por {actividad.unidad}</span>
          </p>
        ) : (
          <MensajeError>Este trabajo no tiene tarifa. Pide que la den de alta.</MensajeError>
        )}
        <MensajeError>{error}</MensajeError>
        <Boton grande className="w-full" disabled={!valida || !tarifa || ocupado} onClick={() => void guardar()}>
          {ocupado ? 'Guardando…' : 'Guardar'}
        </Boton>
      </li>
    )
  }

  return (
    <div className="space-y-4">
      {pasos.length > 1 ? (
        <Boton variante="secundario" onClick={regresar}>← Atrás</Boton>
      ) : (
        <Link to={`/captura/${trabajadorId}`} className="inline-flex min-h-10 items-center rounded-xl border border-sal-300 bg-white px-4 text-sm font-semibold">
          ← Mi semana
        </Link>
      )}
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <ul className="space-y-3">{contenido}</ul>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { EstadoLote } from '../../components/EtiquetaEstado.tsx'
import { Boton, Campo, claseCampo, MensajeError, Pagina, Tabla, Tarjeta } from '../../components/ui.tsx'
import { crearLote, guardarCostoEntrada, guardarEntrada } from '../../data/acciones.ts'
import { useDatos } from '../../data/DatosContext.tsx'
import type { Entrada } from '../../data/tipos.ts'
import { useAccion } from '../../data/useAccion.ts'
import { fechaCorta, hoy } from '../../domain/fechas.ts'
import { kg, numero, porcentaje, porId } from '../../domain/formato.ts'
import { balanceDeLote } from '../../domain/inventario.ts'
import { kgHumedos, mermaSecadoPct, origenDeLote, sacosDisponibles } from '../../domain/trazabilidad.ts'

function NuevaEntrada() {
  const { ejecutar, ocupado, error } = useAccion()
  const inicial = { fecha: hoy(), origen: 'compra', proveedor: '', tipo_sal: 'grano', sacos: '', kg_por_saco: '50', costo_por_saco: '' }
  const [f, setF] = useState(inicial)
  const campo = (nombre: keyof typeof inicial) => ({
    className: claseCampo,
    value: f[nombre],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [nombre]: e.target.value }),
  })

  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() =>
          guardarEntrada({
            fecha: f.fecha,
            origen: f.origen as 'compra' | 'propia',
            proveedor: f.proveedor.trim() || null,
            tipo_sal: f.tipo_sal as 'grano' | 'flor',
            sacos: Number(f.sacos),
            kg_por_saco: Number(f.kg_por_saco),
            costo_por_saco: f.costo_por_saco === '' ? null : Number(f.costo_por_saco),
          }),
        ).then((ok) => ok && setF(inicial))
      }}
    >
      <Campo etiqueta="Fecha"><input type="date" required max={hoy()} {...campo('fecha')} /></Campo>
      <Campo etiqueta="Origen">
        <select {...campo('origen')}><option value="compra">Compra</option><option value="propia">Producción propia</option></select>
      </Campo>
      <Campo etiqueta="Proveedor o salina"><input {...campo('proveedor')} /></Campo>
      <Campo etiqueta="Tipo de sal">
        <select {...campo('tipo_sal')}><option value="grano">Grano</option><option value="flor">Flor de Sal</option></select>
      </Campo>
      <Campo etiqueta="Sacos"><input type="number" min="1" step="1" required {...campo('sacos')} /></Campo>
      <Campo etiqueta="Kg por saco"><input type="number" min="1" step="0.01" required {...campo('kg_por_saco')} /></Campo>
      <Campo etiqueta="Costo por saco ($)"><input type="number" min="0" step="0.01" placeholder="Si ya se sabe" {...campo('costo_por_saco')} /></Campo>
      <Boton type="submit" disabled={ocupado}>Registrar entrada</Boton>
      <div className="col-span-full"><MensajeError>{error}</MensajeError></div>
    </form>
  )
}

function CostoEntrada({ entrada }: { entrada: Entrada }) {
  const { ejecutar, ocupado, error } = useAccion()
  const guardado = entrada.costo_por_saco?.toString() ?? ''
  const [costo, setCosto] = useState(guardado)
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() => guardarCostoEntrada(entrada.id, Number(costo)))
      }}
    >
      <input aria-label={`Costo por saco de ${entrada.folio}`} type="number" min="0" step="0.01" required placeholder="Falta" className={`${claseCampo} w-24!`} value={costo} onChange={(e) => setCosto(e.target.value)} />
      {costo !== guardado && <Boton type="submit" disabled={ocupado}>Guardar</Boton>}
      <MensajeError>{error}</MensajeError>
    </form>
  )
}

function NuevoLote() {
  const { datos } = useDatos()
  const { ejecutar, ocupado, error } = useAccion()
  const navegar = useNavigate()
  const [producto, setProducto] = useState('1')
  const [sacos, setSacos] = useState<Record<number, string>>({})
  // Las sales de sabor se preparan sobre sal de grano (por validar).
  const tipo = porId(datos.productos, Number(producto)).tipo === 'flor' ? 'flor' : 'grano'
  const entradas = datos.entradas_sal.filter((e) => e.tipo_sal === tipo && sacosDisponibles(datos, e.id) > 0)
  const elegidas = entradas.map((e) => ({ entrada_id: e.id, sacos: Number(sacos[e.id] || 0) })).filter((x) => x.sacos > 0)
  const kilos = elegidas.reduce((s, x) => s + x.sacos * porId(datos.entradas_sal, x.entrada_id).kg_por_saco, 0)

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        void ejecutar(() => crearLote(Number(producto), hoy(), elegidas)).then((ok) => {
          if (!ok) return
          setSacos({})
          navegar('/lotes')
        })
      }}
    >
      <div className="max-w-sm">
        <Campo etiqueta="Producto del lote">
          <select className={claseCampo} value={producto} onChange={(e) => { setProducto(e.target.value); setSacos({}) }}>
            {datos.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </Campo>
      </div>
      {entradas.length === 0 ? (
        <p className="text-sm text-piedra-500">No hay sacos de {tipo} disponibles. Registra primero una entrada.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {entradas.map((en) => (
            <Campo key={en.id} etiqueta={`${en.folio} · ${sacosDisponibles(datos, en.id)} sacos disponibles`}>
              <input type="number" min="0" step="1" max={sacosDisponibles(datos, en.id)} placeholder="Sacos a usar" className={claseCampo} value={sacos[en.id] ?? ''} onChange={(e) => setSacos({ ...sacos, [en.id]: e.target.value })} />
            </Campo>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <Boton type="submit" disabled={ocupado || elegidas.length === 0}>Crear lote y extender</Boton>
        {kilos > 0 && <span className="text-sm text-piedra-500">{kg(kilos)} húmedos aprox.</span>}
      </div>
      <MensajeError>{error}</MensajeError>
    </form>
  )
}

export function Lotes() {
  const { datos } = useDatos()
  return (
    <Pagina titulo="Entradas y lotes" descripcion="El peso húmedo es nominal (sacos × kg). El primer pesaje real es ya seca y limpia.">
      <Tarjeta titulo="Lotes">
        <Tabla columnas={['Lote', 'Producto', 'Estado', 'Entradas', 'Húmedo', 'Seco', 'Merma de secado', 'Por envasar']}>
          {[...datos.lotes].reverse().map((l) => {
            const merma = mermaSecadoPct(datos, l.id)
            return (
              <tr key={l.id}>
                <td><Link className="font-semibold text-mar-700 underline" to={`/lotes/${l.id}`}>{l.folio}</Link></td>
                <td>{porId(datos.productos, l.producto_id).nombre}</td>
                <td><EstadoLote estado={l.estado} /></td>
                <td>{origenDeLote(datos, l.id).map((o) => o.entrada.folio).join(', ')}</td>
                <td className="tabular-nums">{kg(kgHumedos(datos, l.id))}</td>
                <td className="tabular-nums">{l.peso_seco_kg === null ? '—' : kg(l.peso_seco_kg)}</td>
                <td className="tabular-nums">{merma === null ? '—' : porcentaje(merma)}</td>
                <td className="tabular-nums">{l.estado === 'envasado' ? kg(balanceDeLote(datos, l.id).porEnvasar) : '—'}</td>
              </tr>
            )
          })}
        </Tabla>
      </Tarjeta>
      <Tarjeta titulo="Nuevo lote"><NuevoLote /></Tarjeta>
      <Tarjeta titulo="Entradas de sal">
        <NuevaEntrada />
        <div className="mt-4">
          <Tabla columnas={['Entrada', 'Fecha', 'Origen', 'Tipo', 'Sacos', 'Peso nominal', 'Sacos libres', 'Costo por saco']}>
            {[...datos.entradas_sal].reverse().map((e) => (
              <tr key={e.id}>
                <td className="font-semibold">{e.folio}</td>
                <td>{fechaCorta(e.fecha)}</td>
                <td>{e.origen === 'compra' ? 'Compra' : 'Propia'}{e.proveedor && ` · ${e.proveedor}`}</td>
                <td>{e.tipo_sal === 'flor' ? 'Flor de Sal' : 'Grano'}</td>
                <td className="tabular-nums">{numero(e.sacos)}</td>
                <td className="tabular-nums">{kg(e.sacos * e.kg_por_saco)}</td>
                <td className="tabular-nums">{numero(sacosDisponibles(datos, e.id))}</td>
                <td><CostoEntrada key={`${e.id}-${e.costo_por_saco}`} entrada={e} /></td>
              </tr>
            ))}
          </Tabla>
        </div>
      </Tarjeta>
    </Pagina>
  )
}

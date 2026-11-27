import { Link } from 'react-router'
import { EstadoDePedido, EstadoLote } from '../../components/EtiquetaEstado.tsx'
import { Avance, Cifra, Etiqueta, Pagina, Tarjeta } from '../../components/ui.tsx'
import { useDatos } from '../../data/DatosContext.tsx'
import { pagoSemanal } from '../../domain/destajo.ts'
import { fechaCorta, fechaLarga, hoy, inicioSemana } from '../../domain/fechas.ts'
import { kg, numero, pesos, porId, sumar } from '../../domain/formato.ts'
import { balanceDeLote } from '../../domain/inventario.ts'
import { mermaConjunta } from '../../domain/mermas.ts'
import { avanceDePedido, estaAtrasado, estadoDePedido } from '../../domain/pedidos.ts'
import { rendimientoSemanal } from '../../domain/reportes.ts'
import { rutaDePedido } from '../pedidos/modulos.ts'

export function Inicio() {
  const { datos } = useDatos()
  const fecha = hoy()
  const lunes = inicioSemana(fecha)
  const pago = sumar(pagoSemanal(datos.registros_produccion, lunes), (p) => Math.round(p.total * 100)) / 100
  const envasado = sumar(datos.trabajadores, (t) => rendimientoSemanal(datos, t.id, lunes).kgEnvasados)
  const lotes = datos.lotes.filter((l) => l.estado !== 'cerrado')
  const pedidos = datos.pedidos
    .filter((p) => estadoDePedido(datos, p.id) !== 'Entregado')
    .sort((a, b) => a.fecha_compromiso.localeCompare(b.fecha_compromiso))
  // Lotes cuya merma de ingredientes supera lo esperado por más de 2 puntos.
  const alertas = datos.lotes.flatMap((l) => {
    const m = mermaConjunta(datos.lote_ingredientes.filter((i) => i.lote_id === l.id))
    return m && m.diferenciaPuntos > 2 ? [{ lote: l, m }] : []
  })

  return (
    <Pagina titulo="Inicio" descripcion={fechaLarga(fecha)}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Envasado esta semana" valor={kg(envasado)} />
        <Cifra etiqueta="Destajo esta semana" valor={pesos(pago)} detalle={<Link className="underline" to="/pagos">Ver pago semanal</Link>} />
        <Cifra etiqueta="Lotes abiertos" valor={lotes.length} />
        <Cifra etiqueta="Pedidos por entregar" valor={pedidos.length} />
      </div>
      {alertas.length > 0 && (
        <Tarjeta titulo="Mermas arriba de lo esperado">
          <ul className="space-y-2 text-sm">
            {alertas.map(({ lote, m }) => (
              <li key={lote.id}>
                <Link className="font-semibold text-mar-700 underline" to={`/lotes/${lote.id}`}>{lote.folio}</Link> · {porId(datos.productos, lote.producto_id).nombre}{' '}
                <Etiqueta tono="sol">{numero(m.real)} % real vs. {numero(m.esperada)} % esperada</Etiqueta>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <Tarjeta titulo="Pedidos por entregar">
          <ul className="divide-y divide-sal-200">
            {pedidos.map((p) => {
              const a = avanceDePedido(datos, p.id)
              return (
                <li key={p.id} className="space-y-1 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span><Link className="font-semibold text-mar-700 underline" to={rutaDePedido(p)}>{p.folio}</Link> · {porId(datos.clientes, p.cliente_id).nombre}</span>
                    <span className="flex gap-1"><Etiqueta>{p.tipo === 'maquila' ? 'Maquila' : 'Venta'}</Etiqueta>{estaAtrasado(datos, p, fecha) && <Etiqueta tono="sol">Atrasado</Etiqueta>}<EstadoDePedido estado={estadoDePedido(datos, p.id)} /></span>
                  </div>
                  <Avance valor={sumar(a, (x) => x.envasadas)} total={sumar(a, (x) => x.linea.bolsas)} />
                  <p className="text-xs text-piedra-500">Entrega {fechaCorta(p.fecha_compromiso)} · {numero(sumar(a, (x) => x.envasadas))} de {numero(sumar(a, (x) => x.linea.bolsas))} bolsas envasadas</p>
                </li>
              )
            })}
          </ul>
        </Tarjeta>
        <Tarjeta titulo="Lotes abiertos">
          <ul className="divide-y divide-sal-200">
            {lotes.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span><Link className="font-semibold text-mar-700 underline" to={`/lotes/${l.id}`}>{l.folio}</Link> · {porId(datos.productos, l.producto_id).nombre}</span>
                <span className="flex items-center gap-2">
                  {l.estado === 'envasado' && <span className="text-piedra-500">{kg(balanceDeLote(datos, l.id).porEnvasar)} por envasar</span>}
                  <EstadoLote estado={l.estado} />
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
    </Pagina>
  )
}

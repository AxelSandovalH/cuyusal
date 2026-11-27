import { type ButtonHTMLAttributes, type ReactNode, useState } from 'react'

const estilos = {
  primario: 'bg-mar-700 text-white hover:bg-mar-800',
  secundario: 'border border-sal-300 bg-white text-piedra-900 hover:bg-sal-100',
  peligro: 'bg-sol-700 text-white hover:opacity-90',
  texto: 'text-mar-700 underline-offset-2 hover:underline',
}

export function Boton({
  variante = 'primario',
  grande = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: keyof typeof estilos; grande?: boolean }) {
  const tamano = grande ? 'min-h-14 min-w-0 px-3 text-lg' : variante === 'texto' ? 'text-sm' : 'min-h-10 px-4 text-sm'
  return (
    <button
      type="button"
      className={`rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${tamano} ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}

/** Botón que pide un segundo toque antes de hacer algo que no se deshace. */
export function BotonConfirmar({ texto, confirmar, onConfirmar }: { texto: string; confirmar: string; onConfirmar: () => void }) {
  const [armado, setArmado] = useState(false)
  if (!armado) return <Boton variante="texto" onClick={() => setArmado(true)}>{texto}</Boton>
  return (
    <span className="inline-flex gap-2">
      <Boton variante="peligro" onClick={() => { setArmado(false); onConfirmar() }}>{confirmar}</Boton>
      <Boton variante="secundario" onClick={() => setArmado(false)}>No</Boton>
    </span>
  )
}

export function Pagina({ titulo, descripcion, acciones, children }: { titulo: string; descripcion?: string; acciones?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{titulo}</h1>
          {descripcion && <p className="mt-1 text-sm text-piedra-500">{descripcion}</p>}
        </div>
        {acciones}
      </header>
      {children}
    </div>
  )
}

export function Tarjeta({ titulo, acciones, children, className = '' }: { titulo?: string; acciones?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-sal-200 bg-white p-4 sm:p-5 ${className}`}>
      {(titulo || acciones) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="text-lg font-bold">{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  )
}

export function Cifra({ etiqueta, valor, detalle }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-sal-200 bg-white p-4">
      <p className="text-sm text-piedra-500">{etiqueta}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
      {detalle && <p className="mt-1 text-xs text-piedra-500">{detalle}</p>}
    </div>
  )
}

/** Tabla con desplazamiento horizontal en pantallas angostas. */
export function Tabla({ columnas, children }: { columnas: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_td]:border-t [&_td]:border-sal-200 [&_td]:px-2 [&_td]:py-2 [&_td]:align-middle [&_td:first-child]:whitespace-nowrap [&_td:not(:first-child)]:whitespace-nowrap">
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th key={i} className="px-2 py-2 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-piedra-500 uppercase">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

const tonos = {
  gris: 'bg-sal-100 text-piedra-700',
  mar: 'bg-mar-50 text-mar-800',
  verde: 'bg-hoja-50 text-hoja-700',
  sol: 'bg-sol-50 text-sol-700',
}

export function Etiqueta({ tono = 'gris', children }: { tono?: keyof typeof tonos; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tonos[tono]}`}>{children}</span>
}

export const claseCampo = 'min-h-10 w-full rounded-lg border border-sal-300 bg-white px-3 text-sm focus:border-mar-500 focus:outline-2 focus:outline-mar-200'

export function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-piedra-500">{etiqueta}</span>
      {children}
    </label>
  )
}

export function MensajeError({ children }: { children: ReactNode }) {
  if (!children) return null
  return <p role="alert" className="rounded-lg bg-sol-50 px-3 py-2 text-sm font-medium text-sol-700">{children}</p>
}

export function Avance({ valor, total }: { valor: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (valor / total) * 100) : 0
  return (
    <div className="h-2 w-full min-w-24 overflow-hidden rounded-full bg-sal-200" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-mar-500" style={{ width: `${pct}%` }} />
    </div>
  )
}

import { MAXIMO_BOLSAS } from '../../domain/carrito.ts'

export function Cantidad({ valor, nombre, onCambiar }: { valor: number; nombre: string; onCambiar: (n: number) => void }) {
  const boton = 'size-11 rounded-lg border border-sal-300 bg-white text-xl font-semibold active:bg-mar-50'
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={boton} aria-label={`Quitar una bolsa de ${nombre}`} onClick={() => onCambiar(valor - 1)}>−</button>
      <input
        aria-label={`Bolsas de ${nombre}`}
        type="number" inputMode="numeric" min="0" max={MAXIMO_BOLSAS}
        value={valor || ''} placeholder="0"
        onChange={(e) => onCambiar(Number(e.target.value))}
        className="h-11 w-20 rounded-lg border border-sal-300 bg-white text-center text-lg font-semibold tabular-nums"
      />
      <button type="button" className={boton} aria-label={`Agregar una bolsa de ${nombre}`} onClick={() => onCambiar(valor + 1)}>+</button>
    </div>
  )
}

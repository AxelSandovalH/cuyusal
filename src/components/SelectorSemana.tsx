import { fechaCorta, hoy, inicioSemana, sumarDias } from '../domain/fechas.ts'
import { Boton } from './ui.tsx'

export function SelectorSemana({ lunes, onCambiar }: { lunes: string; onCambiar: (lunes: string) => void }) {
  const actual = inicioSemana(hoy())
  return (
    <div className="flex items-center gap-2">
      <Boton variante="secundario" aria-label="Semana anterior" onClick={() => onCambiar(sumarDias(lunes, -7))}>←</Boton>
      <span className="min-w-36 text-center text-sm font-semibold">
        {fechaCorta(lunes)} – {fechaCorta(sumarDias(lunes, 6))}
        <span className="block text-xs font-normal text-piedra-500">{lunes === actual ? 'Semana actual' : 'Semana pasada'}</span>
      </span>
      <Boton variante="secundario" aria-label="Semana siguiente" disabled={lunes >= actual} onClick={() => onCambiar(sumarDias(lunes, 7))}>→</Boton>
    </div>
  )
}

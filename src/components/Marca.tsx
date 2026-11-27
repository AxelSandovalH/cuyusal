/**
 * Logotipo oficial (public/marca, ver docs/marca.md). La versión con sol es
 * para fondos oscuros; la turquesa, para fondos claros.
 */
export function Marca({ claro = false, className = 'h-16' }: { claro?: boolean; className?: string }) {
  const archivo = claro ? 'logo-white.svg' : 'logo-cuyusal.svg'
  return <img src={`/marca/${archivo}`} alt="Cuyusal" className={`w-auto ${className}`} />
}

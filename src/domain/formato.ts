const pesosMx = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const numeroMx = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 })

export const pesos = (n: number) => pesosMx.format(n)
export const numero = (n: number) => numeroMx.format(n)
export const kg = (n: number) => `${numero(n)} kg`
export const porcentaje = (n: number) => `${numero(n)} %`

const plurales = { saco: 'sacos', kg: 'kg', bolsa: 'bolsas', tarima: 'tarimas' } as const
export const cantidadConUnidad = (n: number, unidad: keyof typeof plurales) =>
  `${numero(n)} ${n === 1 ? unidad : plurales[unidad]}`

export const sumar = <T>(lista: T[], valor: (x: T) => number) =>
  lista.reduce((total, x) => total + valor(x), 0)

/** Busca por id; lanza un error claro si el dato no existe. */
export function porId<T extends { id: number }>(lista: T[], id: number): T {
  const encontrado = lista.find((x) => x.id === id)
  if (!encontrado) throw new Error(`No se encontró el registro ${id}`)
  return encontrado
}

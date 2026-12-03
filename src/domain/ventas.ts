import { redondear } from './dinero'

export interface LineaVenta {
  producto: string
  precio: number
  cantidad: number
}

/** Calcula el total de una venta en lempiras. */
export function calcularTotalVenta(lineas: LineaVenta[]): number {
  let total = 0
  for (const linea of lineas) {
    if (linea.precio < 0) {
      throw new Error('El precio no puede ser negativo')
    }
    if (!Number.isInteger(linea.cantidad) || linea.cantidad <= 0) {
      throw new Error('La cantidad debe ser un número entero mayor a 0')
    }
    const subtotal = linea.precio * linea.cantidad
    total = total + subtotal
  }
  return redondear(total)
}
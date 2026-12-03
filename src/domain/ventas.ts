import { redondear } from './dinero'

export interface LineaVenta {
  producto: string
  precio: number
  cantidad: number
}

function validarLinea(linea: LineaVenta): void {
  if (linea.precio < 0) {
    throw new Error('El precio no puede ser negativo')
  }
  if (!Number.isInteger(linea.cantidad) || linea.cantidad <= 0) {
    throw new Error('La cantidad debe ser un número entero mayor a 0')
  }
}

/** Subtotal de un producto: precio × cantidad. */
export function calcularSubtotal(linea: LineaVenta): number {
  validarLinea(linea)
  return redondear(linea.precio * linea.cantidad)
}

/** Calcula el total de una venta en lempiras. */
export function calcularTotalVenta(lineas: LineaVenta[]): number {
  const total = lineas.reduce((suma, linea) => suma + calcularSubtotal(linea), 0)
  return redondear(total)
}
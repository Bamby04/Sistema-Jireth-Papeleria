import { redondear } from './dinero'

export type MetodoPago = 'efectivo' | 'transferencia'

export interface VentaResumen {
  total: number
  metodo_pago: MetodoPago
  creado_at: string
}

export interface CierreDelDia {
  cantidadVentas: number
  totalVendido: number
  totalEfectivo: number
  totalTransferencia: number
  ticketPromedio: number
}

/** Indica si una venta ocurrió en el mismo día (fecha local) que el indicado. */
export function esDelDia(venta: VentaResumen, dia: Date): boolean {
  const fecha = new Date(venta.creado_at)
  return (
    fecha.getFullYear() === dia.getFullYear() &&
    fecha.getMonth() === dia.getMonth() &&
    fecha.getDate() === dia.getDate()
  )
}

/** Suma los totales de las ventas cobradas con un método de pago. */
function sumarPorMetodo(ventas: VentaResumen[], metodo: MetodoPago): number {
  const total = ventas
    .filter((venta) => venta.metodo_pago === metodo)
    .reduce((suma, venta) => suma + venta.total, 0)
  return redondear(total)
}

/** Calcula el cierre de caja de un día: cuánto se vendió y cómo se cobró. */
export function calcularCierreDelDia(ventas: VentaResumen[], dia: Date): CierreDelDia {
  const delDia = ventas.filter((venta) => esDelDia(venta, dia))
  const totalEfectivo = sumarPorMetodo(delDia, 'efectivo')
  const totalTransferencia = sumarPorMetodo(delDia, 'transferencia')
  const totalVendido = redondear(totalEfectivo + totalTransferencia)
  const cantidadVentas = delDia.length

  return {
    cantidadVentas,
    totalVendido,
    totalEfectivo,
    totalTransferencia,
    ticketPromedio: cantidadVentas === 0 ? 0 : redondear(totalVendido / cantidadVentas),
  }
}

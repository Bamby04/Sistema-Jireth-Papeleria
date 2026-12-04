import { redondear } from './dinero'

export type TipoCobro = 'por_unidad' | 'precio_fijo' | 'monto_variable'

export interface Servicio {
  nombre: string
  tipoCobro: TipoCobro
  precio: number
}

export interface DatosCobro {
  cantidad?: number
  monto?: number
}

/** Contrato que cumple cada forma de cobrar un servicio. */
export interface EstrategiaCobro {
  calcular(servicio: Servicio, datos: DatosCobro): number
}

const cobroPorUnidad: EstrategiaCobro = {
  calcular(servicio, datos) {
    const cantidad = datos.cantidad ?? 0
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error('La cantidad debe ser un número entero mayor a 0')
    }
    return redondear(servicio.precio * cantidad)
  },
}

const cobroPrecioFijo: EstrategiaCobro = {
  calcular(servicio) {
    return servicio.precio
  },
}

const cobroMontoVariable: EstrategiaCobro = {
  calcular(_servicio, datos) {
    const monto = datos.monto ?? 0
    if (monto <= 0) {
      throw new Error('El monto debe ser mayor a 0')
    }
    return redondear(monto)
  },
}

/** Para agregar una forma de cobro nueva, se agrega aquí sin modificar calcularPrecioServicio. */
export const ESTRATEGIAS_COBRO: Record<TipoCobro, EstrategiaCobro> = {
  por_unidad: cobroPorUnidad,
  precio_fijo: cobroPrecioFijo,
  monto_variable: cobroMontoVariable,
}

/** Calcula cuánto cobrar por un servicio según su forma de cobro. */
export function calcularPrecioServicio(servicio: Servicio, datos: DatosCobro): number {
  return ESTRATEGIAS_COBRO[servicio.tipoCobro].calcular(servicio, datos)
}
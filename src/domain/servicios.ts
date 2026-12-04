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

/** Calcula cuánto cobrar por un servicio según su forma de cobro. */
export function calcularPrecioServicio(servicio: Servicio, datos: DatosCobro): number {
  switch (servicio.tipoCobro) {
    case 'por_unidad': {
      const cantidad = datos.cantidad ?? 0
      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error('La cantidad debe ser un número entero mayor a 0')
      }
      return redondear(servicio.precio * cantidad)
    }
    case 'precio_fijo':
      return servicio.precio
    case 'monto_variable': {
      const monto = datos.monto ?? 0
      if (monto <= 0) {
        throw new Error('El monto debe ser mayor a 0')
      }
      return redondear(monto)
    }
    default:
      throw new Error('Tipo de cobro no soportado')
  }
}
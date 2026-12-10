import { redondear } from './dinero'

export interface LineaCarrito {
  clave: string
  tipo: 'producto' | 'servicio'
  id: number
  nombre: string
  precio: number
  cantidad: number
  maximo?: number
  monto?: number
}

export type LineaParaVenta =
  | { producto_id: number; cantidad: number }
  | { servicio_id: number; cantidad: number; monto?: number }

/** Agrega una línea al carrito o suma la cantidad si ya estaba. */
export function agregarAlCarrito(
  carrito: LineaCarrito[],
  nueva: Omit<LineaCarrito, 'cantidad'>,
  cantidad = 1,
): LineaCarrito[] {
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new Error('La cantidad debe ser un número entero mayor a 0')
  }
  const existente = carrito.find((linea) => linea.clave === nueva.clave)
  const total = (existente?.cantidad ?? 0) + cantidad
  if (nueva.maximo !== undefined && total > nueva.maximo) {
    throw new Error(`Solo hay ${nueva.maximo} en existencia de ${nueva.nombre}`)
  }
  if (existente) {
    return carrito.map((linea) => (linea.clave === nueva.clave ? { ...linea, cantidad: total } : linea))
  }
  return [...carrito, { ...nueva, cantidad }]
}

/** Quita una línea del carrito. */
export function quitarDelCarrito(carrito: LineaCarrito[], clave: string): LineaCarrito[] {
  return carrito.filter((linea) => linea.clave !== clave)
}

/** Total estimado para mostrar en pantalla (el total real lo calcula el servidor). */
export function totalCarrito(carrito: LineaCarrito[]): number {
  return redondear(carrito.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0))
}

/** Convierte el carrito al formato que recibe registrar_venta: solo qué y cuánto, nunca precios. */
export function aLineasVenta(carrito: LineaCarrito[]): LineaParaVenta[] {
  return carrito.map((linea) => {
    if (linea.tipo === 'producto') {
      return { producto_id: linea.id, cantidad: linea.cantidad }
    }
    if (linea.monto !== undefined) {
      return { servicio_id: linea.id, cantidad: 1, monto: linea.monto }
    }
    return { servicio_id: linea.id, cantidad: linea.cantidad }
  })
}

import { describe, it, expect } from 'vitest'
import {
  agregarAlCarrito,
  quitarDelCarrito,
  totalCarrito,
  aLineasVenta,
  type LineaCarrito,
} from '../src/domain/carrito'

const cuaderno = { clave: 'p-1', tipo: 'producto' as const, id: 1, nombre: 'Cuaderno', precio: 20, maximo: 5 }
const impresion = { clave: 's-1', tipo: 'servicio' as const, id: 1, nombre: 'Impresión', precio: 5 }

describe('agregarAlCarrito', () => {
  it('agrega una línea nueva', () => {
    expect(agregarAlCarrito([], cuaderno, 2)).toEqual([{ ...cuaderno, cantidad: 2 }])
  })

  it('suma la cantidad si el producto ya estaba', () => {
    const carrito = agregarAlCarrito(agregarAlCarrito([], cuaderno, 2), cuaderno, 1)
    expect(carrito[0].cantidad).toBe(3)
  })

  it('no deja pasar de la existencia disponible', () => {
    expect(() => agregarAlCarrito([], cuaderno, 6)).toThrow('Solo hay 5')
  })

  it('rechaza una cantidad de cero', () => {
    expect(() => agregarAlCarrito([], impresion, 0)).toThrow()
  })
})

describe('totalCarrito y quitarDelCarrito', () => {
  const carrito: LineaCarrito[] = [
    { ...cuaderno, cantidad: 2 },
    { ...impresion, cantidad: 10 },
  ]

  it('suma el total estimado', () => {
    expect(totalCarrito(carrito)).toBe(90)
  })

  it('quita una línea por su clave', () => {
    expect(quitarDelCarrito(carrito, 'p-1')).toHaveLength(1)
  })
})

describe('aLineasVenta', () => {
  it('envía solo ids y cantidades, nunca precios', () => {
    const recarga: LineaCarrito = {
      clave: 's-5-1', tipo: 'servicio', id: 5, nombre: 'Recarga', precio: 50, cantidad: 1, monto: 50,
    }
    expect(aLineasVenta([{ ...cuaderno, cantidad: 2 }, { ...impresion, cantidad: 3 }, recarga])).toEqual([
      { producto_id: 1, cantidad: 2 },
      { servicio_id: 1, cantidad: 3 },
      { servicio_id: 5, cantidad: 1, monto: 50 },
    ])
  })
})

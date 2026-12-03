import { describe, it, expect } from 'vitest'
import { calcularTotalVenta, calcularSubtotal } from '../src/domain/ventas'

describe('calcularTotalVenta', () => {
  it('suma precio por cantidad de cada producto', () => {
    const venta = [
      { producto: 'Cuaderno', precio: 45, cantidad: 2 },
      { producto: 'Lápiz', precio: 6, cantidad: 3 },
    ]
    expect(calcularTotalVenta(venta)).toBe(108)
  })

  it('una venta sin productos da 0', () => {
    expect(calcularTotalVenta([])).toBe(0)
  })

  it('redondea el total a centavos', () => {
    const venta = [{ producto: 'Impresión', precio: 0.1, cantidad: 3 }]
    expect(calcularTotalVenta(venta)).toBe(0.3)
  })

  it('rechaza una cantidad de cero', () => {
    const venta = [{ producto: 'Cuaderno', precio: 45, cantidad: 0 }]
    expect(() => calcularTotalVenta(venta)).toThrow()
  })

  it('rechaza un precio negativo', () => {
    const venta = [{ producto: 'Cuaderno', precio: -5, cantidad: 1 }]
    expect(() => calcularTotalVenta(venta)).toThrow()
  })
})


describe('calcularSubtotal', () => {
  it('multiplica precio por cantidad de un producto', () => {
    expect(calcularSubtotal({ producto: 'Folder', precio: 4, cantidad: 5 })).toBe(20)
  })
})
    
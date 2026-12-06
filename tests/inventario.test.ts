import { describe, it, expect } from 'vitest'
import { estaBajoDeStock } from '../src/domain/inventario'

describe('estaBajoDeStock', () => {
  it('avisa cuando la existencia es menor al mínimo', () => {
    expect(estaBajoDeStock({ existencia: 2, stock_minimo: 5 })).toBe(true)
  })

  it('avisa cuando la existencia es igual al mínimo', () => {
    expect(estaBajoDeStock({ existencia: 5, stock_minimo: 5 })).toBe(true)
  })

  it('no avisa cuando hay más que el mínimo', () => {
    expect(estaBajoDeStock({ existencia: 20, stock_minimo: 5 })).toBe(false)
  })
})
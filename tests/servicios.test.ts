import { describe, it, expect } from 'vitest'
import { calcularPrecioServicio, ESTRATEGIAS_COBRO, type Servicio } from '../src/domain/servicios'

// Precios de ejemplo para las pruebas, no son los precios reales del negocio
const impresion: Servicio = { nombre: 'Impresión B/N', tipoCobro: 'por_unidad', precio: 3 }
const curriculum: Servicio = { nombre: 'Currículum', tipoCobro: 'precio_fijo', precio: 80 }
const recarga: Servicio = { nombre: 'Recarga', tipoCobro: 'monto_variable', precio: 0 }

describe('calcularPrecioServicio', () => {
  it('cobra las impresiones por página', () => {
    expect(calcularPrecioServicio(impresion, { cantidad: 10 })).toBe(30)
  })

  it('cobra el currículum a precio fijo', () => {
    expect(calcularPrecioServicio(curriculum, {})).toBe(80)
  })

  it('cobra la recarga por el monto que pide el cliente', () => {
    expect(calcularPrecioServicio(recarga, { monto: 50 })).toBe(50)
  })

  it('rechaza cero páginas en un servicio por unidad', () => {
    expect(() => calcularPrecioServicio(impresion, { cantidad: 0 })).toThrow()
  })

  it('rechaza una recarga de cero lempiras', () => {
    expect(() => calcularPrecioServicio(recarga, { monto: 0 })).toThrow()
  })
})

describe('ESTRATEGIAS_COBRO', () => {
  it('tiene una estrategia para cada forma de cobro', () => {
    expect(Object.keys(ESTRATEGIAS_COBRO)).toEqual(['por_unidad', 'precio_fijo', 'monto_variable'])
  })
})
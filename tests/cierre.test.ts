import { describe, it, expect } from 'vitest'
import { calcularCierreDelDia, esDelDia, type VentaResumen } from '../src/domain/cierre'

const hoy = new Date(2026, 11, 8, 18, 0)

function venta(total: number, metodo: VentaResumen['metodo_pago'], fecha: Date): VentaResumen {
  return { total, metodo_pago: metodo, creado_at: fecha.toISOString() }
}

const ventas: VentaResumen[] = [
  venta(108, 'efectivo', new Date(2026, 11, 8, 9, 15)),
  venta(30, 'efectivo', new Date(2026, 11, 8, 11, 40)),
  venta(80.5, 'transferencia', new Date(2026, 11, 8, 15, 5)),
  venta(500, 'efectivo', new Date(2026, 11, 7, 16, 0)), // venta de ayer
]

describe('esDelDia', () => {
  it('reconoce una venta de hoy', () => {
    expect(esDelDia(ventas[0], hoy)).toBe(true)
  })

  it('descarta una venta de ayer', () => {
    expect(esDelDia(ventas[3], hoy)).toBe(false)
  })
})

describe('calcularCierreDelDia', () => {
  it('cuenta solo las ventas del día', () => {
    expect(calcularCierreDelDia(ventas, hoy).cantidadVentas).toBe(3)
  })

  it('separa el total por método de pago', () => {
    const cierre = calcularCierreDelDia(ventas, hoy)
    expect(cierre.totalEfectivo).toBe(138)
    expect(cierre.totalTransferencia).toBe(80.5)
  })

  it('suma el total vendido del día', () => {
    expect(calcularCierreDelDia(ventas, hoy).totalVendido).toBe(218.5)
  })

  it('calcula el ticket promedio redondeado a centavos', () => {
    expect(calcularCierreDelDia(ventas, hoy).ticketPromedio).toBe(72.83)
  })

  it('un día sin ventas da todo en cero', () => {
    expect(calcularCierreDelDia([], hoy)).toEqual({
      cantidadVentas: 0,
      totalVendido: 0,
      totalEfectivo: 0,
      totalTransferencia: 0,
      ticketPromedio: 0,
    })
  })
})

import { describe, it, expect } from 'vitest'
import { redondear, formatearLempiras } from '../src/domain/dinero'

describe('redondear', () => {
  it('corrige el error de suma de decimales', () => {
    expect(redondear(0.1 + 0.2)).toBe(0.3)
  })

  it('redondea medio centavo hacia arriba', () => {
    expect(redondear(1.005)).toBe(1.01)
  })

  it('deja igual un monto que ya tiene dos decimales', () => {
    expect(redondear(45.5)).toBe(45.5)
  })
})

describe('formatearLempiras', () => {
  it('muestra el símbolo L y dos decimales', () => {
    expect(formatearLempiras(1234.5)).toMatch(/L\s?1,234\.50/)
  })
})
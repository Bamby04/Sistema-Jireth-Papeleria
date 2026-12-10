import { describe, expect, it } from 'vitest'
import {
  buscarServicioImpresion,
  mensajeImpresora,
  puedeImprimir,
  totalImpresion,
  type ServicioImpresion,
} from '../src/domain/impresion'

const servicios: ServicioImpresion[] = [
  { id: 1, nombre: 'Copia B/N carta una cara', precio: 2, imp_tipo: 'copia', imp_color: 'bn', imp_tamano: 'carta', imp_caras: 'una' },
  { id: 2, nombre: 'Impresión color oficio doble cara', precio: 15, imp_tipo: 'impresion', imp_color: 'color', imp_tamano: 'oficio', imp_caras: 'doble' },
]

describe('buscarServicioImpresion', () => {
  it('encuentra la combinación exacta', () => {
    const encontrado = buscarServicioImpresion(servicios, { tipo: 'impresion', color: 'color', tamano: 'oficio', caras: 'doble' })
    expect(encontrado?.id).toBe(2)
  })

  it('devuelve undefined si la combinación no existe', () => {
    const encontrado = buscarServicioImpresion(servicios, { tipo: 'copia', color: 'color', tamano: 'carta', caras: 'una' })
    expect(encontrado).toBeUndefined()
  })
})

describe('puedeImprimir', () => {
  it('permite todo si la impresora funciona', () => {
    expect(puedeImprimir('funciona', 'bn')).toBe(true)
    expect(puedeImprimir('funciona', 'color')).toBe(true)
  })

  it('solo permite blanco y negro si no hay color', () => {
    expect(puedeImprimir('solo_bn', 'bn')).toBe(true)
    expect(puedeImprimir('solo_bn', 'color')).toBe(false)
  })

  it('bloquea todo si la impresora no funciona', () => {
    expect(puedeImprimir('no_funciona', 'bn')).toBe(false)
    expect(puedeImprimir('no_funciona', 'color')).toBe(false)
  })
})

describe('totalImpresion', () => {
  it('multiplica precio por cantidad y redondea', () => {
    expect(totalImpresion(2, 10)).toBe(20)
    expect(totalImpresion(0.1, 3)).toBe(0.3)
  })

  it('rechaza cantidades inválidas', () => {
    expect(() => totalImpresion(2, 0)).toThrow()
    expect(() => totalImpresion(2, 1.5)).toThrow()
  })

  it('rechaza precio negativo', () => {
    expect(() => totalImpresion(-1, 2)).toThrow()
  })
})

describe('mensajeImpresora', () => {
  it('no muestra aviso si funciona', () => {
    expect(mensajeImpresora('funciona', null)).toBeNull()
  })

  it('muestra el motivo cuando no funciona', () => {
    expect(mensajeImpresora('no_funciona', 'en reparación')).toBe('🔴 La impresora no está funcionando: en reparación')
  })

  it('avisa de solo blanco y negro sin motivo', () => {
    expect(mensajeImpresora('solo_bn', '  ')).toBe('🟡 Solo blanco y negro')
  })
})

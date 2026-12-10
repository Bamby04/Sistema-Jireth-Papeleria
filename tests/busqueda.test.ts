import { describe, it, expect } from 'vitest'
import { normalizar, coincide, buscar } from '../src/domain/busqueda'

const articulos = [
  { nombre: 'Cuaderno espiral blanco' },
  { nombre: 'Lapicero tinta negra BIC' },
  { nombre: 'Impresión a color' },
]

describe('normalizar', () => {
  it('quita tildes y mayúsculas', () => {
    expect(normalizar('  Impresión ')).toBe('impresion')
  })
})

describe('coincide', () => {
  it('encuentra con palabras incompletas', () => {
    expect(coincide('Cuaderno espiral blanco', 'cuad esp')).toBe(true)
  })

  it('ignora tildes al buscar', () => {
    expect(coincide('Impresión a color', 'impresion')).toBe(true)
  })

  it('no coincide si falta una palabra', () => {
    expect(coincide('Cuaderno espiral blanco', 'cuaderno rojo')).toBe(false)
  })
})

describe('buscar', () => {
  it('una búsqueda vacía no devuelve nada', () => {
    expect(buscar(articulos, '   ')).toEqual([])
  })

  it('respeta el límite de resultados', () => {
    expect(buscar(articulos, 'a', 2)).toHaveLength(2)
  })
})

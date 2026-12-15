import { describe, expect, it } from 'vitest'
import {
  correoValido,
  curriculumVacio,
  entradasLlenas,
  fotoValida,
  nombreArchivoPdf,
  puedeImprimirCurriculum,
  separarHabilidades,
  telefonoValido,
  validarCurriculum,
  TAMANO_MAXIMO_FOTO,
} from '../src/domain/curriculum'

describe('separarHabilidades', () => {
  it('separa por comas y saltos de línea, sin repetidos', () => {
    expect(separarHabilidades('Excel, Word\n excel ,Atención al cliente,,')).toEqual([
      'Excel',
      'Word',
      'Atención al cliente',
    ])
  })

  it('limita a 12 habilidades', () => {
    const texto = Array.from({ length: 20 }, (_, i) => `H${i}`).join(',')
    expect(separarHabilidades(texto)).toHaveLength(12)
  })
})

describe('entradasLlenas', () => {
  it('quita las entradas vacías', () => {
    const lista = [
      { puesto: '', empresa: ' ' },
      { puesto: 'Cajera', empresa: '' },
    ]
    expect(entradasLlenas(lista)).toEqual([{ puesto: 'Cajera', empresa: '' }])
  })
})

describe('telefonoValido y correoValido', () => {
  it('acepta teléfonos de Honduras', () => {
    expect(telefonoValido('9876-5432')).toBe(true)
    expect(telefonoValido('+504 9876 5432')).toBe(true)
    expect(telefonoValido('12345')).toBe(false)
  })

  it('valida correos', () => {
    expect(correoValido('ana@gmail.com')).toBe(true)
    expect(correoValido('ana@gmail')).toBe(false)
  })
})

describe('validarCurriculum', () => {
  it('pide el nombre', () => {
    expect(validarCurriculum(curriculumVacio())).toContain('Escriba el nombre completo')
  })

  it('acepta un currículum correcto', () => {
    const datos = { ...curriculumVacio(), nombre: 'Ana López', telefono: '98765432', correo: 'ana@gmail.com' }
    expect(validarCurriculum(datos)).toEqual([])
  })

  it('revisa teléfono, correo y referencias', () => {
    const datos = {
      ...curriculumVacio(),
      nombre: 'Ana López',
      telefono: '123',
      correo: 'malo',
      referencias: [{ nombre: 'Luis', relacion: 'Jefe', telefono: '1' }],
    }
    expect(validarCurriculum(datos)).toHaveLength(3)
  })
})

describe('fotoValida', () => {
  it('acepta JPG pequeño', () => {
    expect(fotoValida('image/jpeg', 1000)).toBeNull()
  })

  it('rechaza otros tipos y fotos pesadas', () => {
    expect(fotoValida('application/pdf', 1000)).not.toBeNull()
    expect(fotoValida('image/png', TAMANO_MAXIMO_FOTO + 1)).not.toBeNull()
  })
})

describe('puedeImprimirCurriculum', () => {
  it('bloquea solo si la impresora no funciona', () => {
    expect(puedeImprimirCurriculum('funciona')).toBe(true)
    expect(puedeImprimirCurriculum('solo_bn')).toBe(true)
    expect(puedeImprimirCurriculum('no_funciona')).toBe(false)
  })
})

describe('nombreArchivoPdf', () => {
  it('quita tildes y espacios', () => {
    expect(nombreArchivoPdf('Ana María López')).toBe('Curriculum-Ana-Maria-Lopez.pdf')
  })

  it('usa un nombre por defecto si está vacío', () => {
    expect(nombreArchivoPdf('  ')).toBe('Curriculum-sin-nombre.pdf')
  })
})

describe('correoValido casos extra', () => {
  it('rechaza dos arrobas, espacios y puntos al borde', () => {
    expect(correoValido('a@b@c.com')).toBe(false)
    expect(correoValido('ana lopez@gmail.com')).toBe(false)
    expect(correoValido('@gmail.com')).toBe(false)
    expect(correoValido('ana@.com')).toBe(false)
    expect(correoValido('ana@gmail.')).toBe(false)
  })
})
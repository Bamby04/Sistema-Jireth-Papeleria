import type { EstadoImpresora } from './impresion'

export type Plantilla = 'clasica' | 'moderna' | 'sencilla'

export interface Experiencia {
  puesto: string
  empresa: string
  periodo: string
  descripcion: string
}

export interface Estudio {
  titulo: string
  institucion: string
  periodo: string
}

export interface Referencia {
  nombre: string
  relacion: string
  telefono: string
}

export interface DatosCurriculum {
  nombre: string
  profesion: string
  telefono: string
  correo: string
  direccion: string
  perfil: string
  habilidades: string
  experiencia: Experiencia[]
  estudios: Estudio[]
  referencias: Referencia[]
}

export const LIMITES = { experiencia: 5, estudios: 5, referencias: 3, habilidades: 12 } as const

export const TAMANO_MAXIMO_FOTO = 2 * 1024 * 1024
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']

export function experienciaVacia(): Experiencia {
  return { puesto: '', empresa: '', periodo: '', descripcion: '' }
}

export function estudioVacio(): Estudio {
  return { titulo: '', institucion: '', periodo: '' }
}

export function referenciaVacia(): Referencia {
  return { nombre: '', relacion: '', telefono: '' }
}

export function curriculumVacio(): DatosCurriculum {
  return {
    nombre: '',
    profesion: '',
    telefono: '',
    correo: '',
    direccion: '',
    perfil: '',
    habilidades: '',
    experiencia: [experienciaVacia()],
    estudios: [estudioVacio()],
    referencias: [referenciaVacia()],
  }
}

/** Convierte "Excel, Word\nAtención al cliente" en una lista limpia y sin repetidos. */
export function separarHabilidades(texto: string): string[] {
  const vistas = new Set<string>()
  const resultado: string[] = []
  for (const parte of texto.split(/[,\n]/)) {
    const limpia = parte.trim()
    const clave = limpia.toLowerCase()
    if (limpia && !vistas.has(clave)) {
      vistas.add(clave)
      resultado.push(limpia)
    }
  }
  return resultado.slice(0, LIMITES.habilidades)
}

/** Quita las entradas que están completamente vacías. */
export function entradasLlenas<T extends object>(lista: T[]): T[] {
  return lista.filter((entrada) =>
    Object.values(entrada).some((valor) => typeof valor === 'string' && valor.trim() !== ''),
  )
}

/** Teléfono de Honduras: 8 dígitos, con o sin +504. */
export function telefonoValido(telefono: string): boolean {
  return /^(\+?504)?\d{8}$/.test(telefono.replace(/[\s-]/g, ''))
}

/** Revisa el correo sin expresiones regulares lentas: algo@dominio.algo, sin espacios. */
export function correoValido(correo: string): boolean {
  const texto = correo.trim()
  const arroba = texto.indexOf('@')
  if (arroba <= 0 || arroba !== texto.lastIndexOf('@') || /\s/.test(texto)) return false
  const dominio = texto.slice(arroba + 1)
  const punto = dominio.lastIndexOf('.')
  return punto > 0 && punto < dominio.length - 1
}

/** Devuelve la lista de problemas; si está vacía, el currículum está listo. */
export function validarCurriculum(datos: DatosCurriculum): string[] {
  const errores: string[] = []
  if (datos.nombre.trim().length < 3) errores.push('Escriba el nombre completo')
  if (datos.telefono.trim() && !telefonoValido(datos.telefono)) errores.push('El teléfono debe tener 8 dígitos')
  if (datos.correo.trim() && !correoValido(datos.correo)) errores.push('El correo no es válido')
  for (const referencia of datos.referencias) {
    if (referencia.telefono.trim() && !telefonoValido(referencia.telefono)) {
      errores.push(`El teléfono de la referencia ${referencia.nombre || 'sin nombre'} debe tener 8 dígitos`)
    }
  }
  return errores
}

export function fotoValida(tipo: string, tamano: number): string | null {
  if (!TIPOS_FOTO.includes(tipo)) return 'La foto debe ser JPG, PNG o WebP'
  if (tamano > TAMANO_MAXIMO_FOTO) return 'La foto debe pesar menos de 2 MB'
  return null
}

/** El currículum se puede guardar en PDF siempre, pero imprimir solo si la impresora funciona. */
export function puedeImprimirCurriculum(estado: EstadoImpresora): boolean {
  return estado !== 'no_funciona'
}

/** Nombre seguro para el archivo PDF: "Curriculum-Ana-Lopez.pdf". */
export function nombreArchivoPdf(nombre: string): string {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .split('-')
    .filter(Boolean)
    .join('-')
  return `Curriculum-${limpio || 'sin-nombre'}.pdf`
}

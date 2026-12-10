export type TipoImpresion = 'copia' | 'impresion'
export type ColorImpresion = 'bn' | 'color'
export type TamanoPapel = 'carta' | 'oficio'
export type CarasImpresion = 'una' | 'doble'
export type EstadoImpresora = 'funciona' | 'solo_bn' | 'no_funciona'

export interface OpcionesImpresion {
  tipo: TipoImpresion
  color: ColorImpresion
  tamano: TamanoPapel
  caras: CarasImpresion
}

export interface ServicioImpresion {
  id: number
  nombre: string
  precio: number
  imp_tipo: TipoImpresion
  imp_color: ColorImpresion
  imp_tamano: TamanoPapel
  imp_caras: CarasImpresion
}

export function buscarServicioImpresion(
  servicios: ServicioImpresion[],
  opciones: OpcionesImpresion,
): ServicioImpresion | undefined {
  return servicios.find(
    (s) =>
      s.imp_tipo === opciones.tipo &&
      s.imp_color === opciones.color &&
      s.imp_tamano === opciones.tamano &&
      s.imp_caras === opciones.caras,
  )
}

export function puedeImprimir(estado: EstadoImpresora, color: ColorImpresion): boolean {
  if (estado === 'no_funciona') return false
  if (estado === 'solo_bn') return color === 'bn'
  return true
}

export function totalImpresion(precio: number, cantidad: number): number {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new Error('La cantidad debe ser un número entero mayor que 0')
  }
  if (precio < 0) {
    throw new Error('El precio no puede ser negativo')
  }
  return Math.round((precio * cantidad + Number.EPSILON) * 100) / 100
}

export function mensajeImpresora(estado: EstadoImpresora, motivo: string | null): string | null {
  const detalle = motivo?.trim() ? `: ${motivo.trim()}` : ''
  if (estado === 'no_funciona') return `🔴 La impresora no está funcionando${detalle}`
  if (estado === 'solo_bn') return `🟡 Solo blanco y negro${detalle}`
  return null
}

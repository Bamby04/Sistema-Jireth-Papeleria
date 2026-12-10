import type { CarasImpresion, ColorImpresion, EstadoImpresora, TamanoPapel, TipoImpresion } from '../domain/impresion'

export type EstadoProducto = 'disponible' | 'agotado' | 'proximamente'

export interface ProductoPanel {
  id: number
  nombre: string
  precio: number
  existencia: number
  stock_minimo: number
  favorito: boolean
  estado: EstadoProducto
}

export interface ServicioPanel {
  id: number
  nombre: string
  tipo_cobro: string
  precio: number
  favorito: boolean
  pausado: boolean
  motivo_pausa: string | null
  grupo: string | null
  imp_tipo: TipoImpresion | null
  imp_color: ColorImpresion | null
  imp_tamano: TamanoPapel | null
  imp_caras: CarasImpresion | null
}

export interface ImpresoraPanel {
  estado: EstadoImpresora
  motivo: string | null
}

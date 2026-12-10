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
}

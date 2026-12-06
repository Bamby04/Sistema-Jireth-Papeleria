export interface ProductoInventario {
  existencia: number
  stock_minimo: number
}

/** Un producto está bajo de stock cuando quedan igual o menos unidades que el mínimo. */
export function estaBajoDeStock(producto: ProductoInventario): boolean {
  return producto.existencia <= producto.stock_minimo
}
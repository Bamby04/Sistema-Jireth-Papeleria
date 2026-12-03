/** Redondea un monto a centavos (2 decimales). */
export function redondear(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

/** Muestra un monto en lempiras, por ejemplo: L 1,234.50 */
export function formatearLempiras(valor: number): string {
  return new Intl.NumberFormat('es-HN', {
    style: 'currency',
    currency: 'HNL',
  }).format(valor)
}
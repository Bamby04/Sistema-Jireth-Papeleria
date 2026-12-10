/** Quita tildes, pasa a minúsculas y recorta espacios. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Cada palabra buscada debe aparecer en el nombre ("cuad esp" encuentra "Cuaderno espiral"). */
export function coincide(nombre: string, consulta: string): boolean {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean)
  const textoNombre = normalizar(nombre)
  return palabras.every((palabra) => textoNombre.includes(palabra))
}

/** Devuelve los primeros resultados que coinciden con la búsqueda. */
export function buscar<T extends { nombre: string }>(articulos: T[], consulta: string, limite = 8): T[] {
  if (normalizar(consulta) === '') return []
  return articulos.filter((articulo) => coincide(articulo.nombre, consulta)).slice(0, limite)
}

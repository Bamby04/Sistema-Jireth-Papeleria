import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSesion } from '../lib/useSesion'

/** Solo muestra su contenido si hay sesión; si no, manda al login. */
export default function RutaPrivada({ children }: { children: ReactNode }) {
  const { sesion, cargando } = useSesion()

  if (cargando) return <p className="p-8 text-slate-600">Cargando…</p>
  if (!sesion) return <Navigate to="/login" replace />
  return children
}
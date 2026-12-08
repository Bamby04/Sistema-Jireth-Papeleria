import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { marcarSesion } from './cookieSesion'

/** Devuelve la sesión actual y se actualiza cuando el usuario entra o sale. */
export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
        supabase.auth
      .getSession()
      .then(({ data }) => {
        setSesion(data.session)
        marcarSesion(data.session !== null)
      })
      .catch(() => setSesion(null))
      .finally(() => setCargando(false))

    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSesion(nueva)
      marcarSesion(nueva !== null)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  return { sesion, cargando }
}
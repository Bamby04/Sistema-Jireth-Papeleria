import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import { estaBajoDeStock } from '../domain/inventario'

interface Perfil {
  nombre: string
  rol: string
}

interface Producto {
  id: number
  nombre: string
  precio: number
  existencia: number
  stock_minimo: number
}

interface Servicio {
  id: number
  nombre: string
  tipo_cobro: string
  precio: number
}

export default function Admin() {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [productos, setProductos] = useState<Producto[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    async function cargar() {
      const { data: usuario } = await supabase.auth.getUser()
      const [respPerfil, respProductos, respServicios] = await Promise.all([
        supabase.from('perfiles').select('nombre, rol').eq('id', usuario.user?.id ?? '').maybeSingle(),
        supabase.from('productos').select('id, nombre, precio, existencia, stock_minimo').order('nombre'),
        supabase.from('servicios').select('id, nombre, tipo_cobro, precio').order('nombre'),
      ])
      if (respPerfil.error || respProductos.error || respServicios.error) {
        setError('No se pudieron cargar los datos')
        return
      }
      setPerfil(respPerfil.data)
      setProductos(respProductos.data ?? [])
      setServicios(respServicios.data ?? [])
    }
    cargar().catch(() => setError('No se pudieron cargar los datos'))
  }, [])

  async function salir() {
    await supabase.auth.signOut()
   void navegar('/login', { replace: true })
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-blue-900">Panel de Jireht</h1>
          {perfil && (
            <p className="text-slate-600">
              {perfil.nombre} · <span className="capitalize">{perfil.rol}</span>
            </p>
          )}
        </div>
        <button onClick={salir} className="rounded-lg border border-slate-300 px-4 py-2">
          Cerrar sesión
        </button>
      </header>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-slate-800">Productos</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {productos.map((producto) => (
            <li key={producto.id} className="rounded-lg bg-white p-4 shadow-sm">
              <p className="font-medium">{producto.nombre}</p>
              <p className="text-slate-600">
                {formatearLempiras(producto.precio)} · {producto.existencia} en existencia
              </p>
              {estaBajoDeStock(producto) && (
                <p className="mt-1 text-sm font-semibold text-amber-700">⚠ Stock bajo</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-slate-800">Servicios</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {servicios.map((servicio) => (
            <li key={servicio.id} className="rounded-lg bg-white p-4 shadow-sm">
              <p className="font-medium">{servicio.nombre}</p>
              <p className="text-slate-600">
                {servicio.tipo_cobro === 'monto_variable'
                  ? 'Monto variable'
                  : formatearLempiras(servicio.precio)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import { estaBajoDeStock } from '../domain/inventario'
import Venta, { type ProductoVenta, type ServicioVenta } from '../components/Venta'
import Cierre from '../components/Cierre'

interface Perfil {
  nombre: string
  rol: string
}

type Pestana = 'vender' | 'inventario' | 'cierre'

const PESTANAS: { id: Pestana; etiqueta: string }[] = [
  { id: 'vender', etiqueta: '🛒 Vender' },
  { id: 'inventario', etiqueta: '📦 Inventario' },
  { id: 'cierre', etiqueta: '💰 Cierre del día' },
]

export default function Admin() {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [productos, setProductos] = useState<ProductoVenta[]>([])
  const [servicios, setServicios] = useState<ServicioVenta[]>([])
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState<Pestana>('vender')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    async function cargar() {
      const { data: usuario } = await supabase.auth.getUser()
      const [respPerfil, respProductos, respServicios] = await Promise.all([
        supabase.from('perfiles').select('nombre, rol').eq('id', usuario.user?.id ?? '').maybeSingle(),
        supabase
          .from('productos')
          .select('id, nombre, precio, existencia, stock_minimo, favorito')
          .eq('activo', true)
          .order('nombre'),
          supabase.from('servicios').select('id, nombre, tipo_cobro, precio, favorito').eq('activo', true).order('nombre'),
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
  }, [version])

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
        <button onClick={() => void salir()} className="rounded-lg border border-slate-300 px-4 py-2">
          Cerrar sesión
        </button>
      </header>

      <nav className="mt-6 flex gap-2 overflow-x-auto" aria-label="Secciones del panel">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPestana(p.id)}
            aria-current={pestana === p.id ? 'page' : undefined}
            className={`whitespace-nowrap rounded-lg px-4 py-2 font-semibold ${
              pestana === p.id ? 'bg-blue-900 text-white' : 'bg-white text-slate-700 shadow-sm'
            }`}
          >
            {p.etiqueta}
          </button>
        ))}
      </nav>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      <section className="mt-6">
        {pestana === 'vender' && (
          <Venta
            productos={productos}
            servicios={servicios}
            onVentaRegistrada={() => setVersion((v) => v + 1)}
          />
        )}

        {pestana === 'inventario' && (
          <ul className="grid gap-3 md:grid-cols-2">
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
        )}

        {pestana === 'cierre' && <Cierre version={version} />}
      </section>
    </main>
  )
}

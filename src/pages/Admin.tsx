import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { ImpresoraPanel, ProductoPanel, ServicioPanel } from '../lib/tipos'
import { mensajeImpresora, type ServicioImpresion } from '../domain/impresion'
import Venta from '../components/Venta'
import Inventario from '../components/Inventario'
import Cierre from '../components/Cierre'
import Impresora from '../components/Impresora'
import Curriculum from '../components/Curriculum'

interface Perfil {
  nombre: string
  rol: string
}

type Pestana = 'vender' | 'curriculum' | 'inventario' | 'cierre'

const PESTANAS: { id: Pestana; etiqueta: string }[] = [
  { id: 'vender', etiqueta: '🛒 Vender' },
  { id: 'curriculum', etiqueta: '📄 Currículum' },
  { id: 'inventario', etiqueta: '📦 Inventario' },
  { id: 'cierre', etiqueta: '💰 Cierre del día' },
]

export default function Admin() {
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [productos, setProductos] = useState<ProductoPanel[]>([])
  const [servicios, setServicios] = useState<ServicioPanel[]>([])
  const [impresora, setImpresora] = useState<ImpresoraPanel>({ estado: 'funciona', motivo: null })
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState<Pestana>('vender')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    async function cargar() {
      const { data: usuario } = await supabase.auth.getUser()
      const [respPerfil, respProductos, respServicios, respImpresora] = await Promise.all([
        supabase.from('perfiles').select('nombre, rol').eq('id', usuario.user?.id ?? '').maybeSingle(),
        supabase
          .from('productos')
          .select('id, nombre, precio, existencia, stock_minimo, favorito, estado')
          .eq('activo', true)
          .order('nombre'),
        supabase
          .from('servicios')
          .select(
            'id, nombre, tipo_cobro, precio, favorito, pausado, motivo_pausa, grupo, imp_tipo, imp_color, imp_tamano, imp_caras',
          )
          .eq('activo', true)
          .order('nombre'),
        supabase.from('impresora').select('estado, motivo').eq('id', 1).maybeSingle(),
      ])
      if (respPerfil.error || respProductos.error || respServicios.error || respImpresora.error) {
        setError('No se pudieron cargar los datos')
        return
      }
      setPerfil(respPerfil.data)
      setProductos((respProductos.data ?? []) as ProductoPanel[])
      setServicios((respServicios.data ?? []) as ServicioPanel[])
      if (respImpresora.data) setImpresora(respImpresora.data as ImpresoraPanel)
    }
    cargar().catch(() => setError('No se pudieron cargar los datos'))
  }, [version])

  async function salir() {
    await supabase.auth.signOut()
    void navegar('/login', { replace: true })
  }

  const esPropietaria = perfil?.rol === 'propietaria'
  const recargar = () => setVersion((v) => v + 1)
  const serviciosNormales = servicios.filter((s) => s.grupo !== 'impresion')
  const serviciosImpresion: ServicioImpresion[] = servicios.flatMap((s) =>
    s.grupo === 'impresion' && s.imp_tipo && s.imp_color && s.imp_tamano && s.imp_caras
      ? [
          {
            id: s.id,
            nombre: s.nombre,
            precio: s.precio,
            imp_tipo: s.imp_tipo,
            imp_color: s.imp_color,
            imp_tamano: s.imp_tamano,
            imp_caras: s.imp_caras,
          },
        ]
      : [],
  )
  const pausados = serviciosNormales.filter((s) => s.pausado)
  const avisoImpresora = mensajeImpresora(impresora.estado, impresora.motivo)
  const avisos = [
    ...(avisoImpresora ? [avisoImpresora] : []),
    ...pausados.map((s) => `⚠ ${s.nombre} sin servicio${s.motivo_pausa ? `: ${s.motivo_pausa}` : ''}`),
  ]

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

      {esPropietaria && <Impresora impresora={impresora} onCambio={recargar} />}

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

      {avisos.length > 0 && (
        <div
          className={`mt-4 rounded-lg p-3 ${
            impresora.estado === 'no_funciona' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'
          }`}
        >
          <p className="font-semibold">Avisos</p>
          <ul className="mt-1 list-disc pl-5">
            {avisos.map((aviso) => (
              <li key={aviso}>{aviso}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="mt-6">
        {pestana === 'vender' && (
          <Venta
            productos={productos.filter((p) => p.estado === 'disponible')}
            servicios={serviciosNormales.filter((s) => !s.pausado)}
            serviciosImpresion={serviciosImpresion}
            estadoImpresora={impresora.estado}
            onVentaRegistrada={recargar}
          />
        )}
        {pestana === 'curriculum' && <Curriculum estadoImpresora={impresora.estado} />}
        {pestana === 'inventario' && (
          <Inventario
            productos={productos}
            servicios={serviciosNormales}
            esPropietaria={esPropietaria}
            onCambio={recargar}
          />
        )}
        {pestana === 'cierre' && <Cierre version={version} esPropietaria={esPropietaria} onCambio={recargar} />}
      </section>
    </main>
  )
}

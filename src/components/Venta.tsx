import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import { buscar } from '../domain/busqueda'
import {
  agregarAlCarrito,
  quitarDelCarrito,
  totalCarrito,
  aLineasVenta,
  type LineaCarrito,
} from '../domain/carrito'

export interface ProductoVenta {
  id: number
  nombre: string
  precio: number
  existencia: number
  stock_minimo: number
  favorito: boolean
}

export interface ServicioVenta {
  id: number
  nombre: string
  tipo_cobro: string
  precio: number
  favorito: boolean
}

interface Articulo {
  clave: string
  tipo: 'producto' | 'servicio'
  id: number
  nombre: string
  precio: number
  existencia?: number
  variable: boolean
  favorito: boolean
}

interface Props {
  productos: ProductoVenta[]
  servicios: ServicioVenta[]
  onVentaRegistrada: () => void
}

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']

export default function Venta({ productos, servicios, onVentaRegistrada }: Props) {
  const [carrito, setCarrito] = useState<LineaCarrito[]>([])
  const [consulta, setConsulta] = useState('')
  const [seleccionado, setSeleccionado] = useState<Articulo | null>(null)
  const [teclado, setTeclado] = useState('')
  const [metodo, setMetodo] = useState<'efectivo' | 'transferencia'>('efectivo')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const articulos = useMemo<Articulo[]>(
    () => [
      ...productos.map((p) => ({
        clave: `p-${p.id}`, tipo: 'producto' as const, id: p.id, nombre: p.nombre,
        precio: p.precio, existencia: p.existencia, variable: false, favorito: p.favorito,
      })),
      ...servicios.map((s) => ({
        clave: `s-${s.id}`, tipo: 'servicio' as const, id: s.id, nombre: s.nombre,
        precio: s.precio, variable: s.tipo_cobro === 'monto_variable', favorito: s.favorito,
      })),
    ],
    [productos, servicios],
  )

  const resultados = buscar(articulos, consulta)
  const favoritos = articulos.filter((a) => a.favorito)

  function agregar(articulo: Articulo, numero: number): boolean {
    setMensaje('')
    setError('')
    try {
      if (articulo.variable) {
        setCarrito(
          agregarAlCarrito(carrito, {
            clave: `${articulo.clave}-${Date.now()}`, tipo: 'servicio', id: articulo.id,
            nombre: `${articulo.nombre} (${formatearLempiras(numero)})`, precio: numero, monto: numero,
          }),
        )
      } else {
        setCarrito(
          agregarAlCarrito(
            carrito,
            {
              clave: articulo.clave, tipo: articulo.tipo, id: articulo.id,
              nombre: articulo.nombre, precio: articulo.precio, maximo: articulo.existencia,
            },
            numero,
          ),
        )
      }
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo agregar')
      return false
    }
  }

  function abrirTeclado(articulo: Articulo) {
    setSeleccionado(articulo)
    setTeclado('')
    setError('')
  }

  function pulsar(tecla: string) {
    if (tecla === '⌫') setTeclado(teclado.slice(0, -1))
    else if (!(tecla === '.' && teclado.includes('.'))) setTeclado(teclado + tecla)
  }

  function confirmarTeclado() {
    if (!seleccionado) return
    const numero = Number(teclado)
    if (!(numero > 0)) {
      setError(seleccionado.variable ? 'Escriba el monto' : 'Escriba la cantidad')
      return
    }
    if (agregar(seleccionado, numero)) {
      setSeleccionado(null)
      setConsulta('')
    }
  }

  // Enter en el buscador: agrega 1 del primer resultado (o pide el monto si es variable)
  function alBuscar(evento: FormEvent) {
    evento.preventDefault()
    const primero = resultados[0]
    if (!primero) return
    if (primero.variable) {
      abrirTeclado(primero)
    } else if (agregar(primero, 1)) {
      setConsulta('')
    }
  }

  async function cobrar() {
    if (carrito.length === 0) return
    setEnviando(true)
    setError('')
    const total = totalCarrito(carrito)
    const { data, error } = await supabase.rpc('registrar_venta', {
      p_lineas: aLineasVenta(carrito),
      p_metodo_pago: metodo,
    })
    setEnviando(false)
    if (error) {
      setError(error.message)
      return
    }
    setCarrito([])
    setMensaje(`Venta #${data} registrada por ${formatearLempiras(total)}`)
    onVentaRegistrada()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div>
        <form onSubmit={alBuscar}>
          <input
            type="search"
            autoFocus
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="🔍 Buscar producto o servicio y presionar Enter"
            aria-label="Buscar producto o servicio"
            className="w-full rounded-xl border border-slate-300 p-4 text-lg"
          />
        </form>

        {resultados.length > 0 && (
          <ul className="mt-2 divide-y rounded-xl bg-white shadow">
            {resultados.map((articulo) => (
              <li key={articulo.clave}>
                <button
                  onClick={() => abrirTeclado(articulo)}
                  className="flex w-full justify-between p-3 text-left hover:bg-slate-50"
                >
                  <span>{articulo.nombre}</span>
                  <span className="text-slate-600">
                    {articulo.variable ? 'Monto' : formatearLempiras(articulo.precio)}
                    {articulo.existencia !== undefined && ` · ${articulo.existencia} disp.`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-6 text-lg font-semibold text-slate-800">⭐ Más vendidos</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {favoritos.map((articulo) => (
            <button
              key={articulo.clave}
              onClick={() => abrirTeclado(articulo)}
              disabled={articulo.existencia === 0}
              className="rounded-xl bg-white p-4 text-left shadow-sm hover:ring-2 hover:ring-blue-900 disabled:opacity-40"
            >
              <span className="block font-semibold">{articulo.nombre}</span>
              <span className="text-sm text-slate-600">
                {articulo.existencia === 0
                  ? 'Agotado'
                  : articulo.variable
                    ? 'Monto libre'
                    : formatearLempiras(articulo.precio)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <aside className="h-fit rounded-xl bg-white p-4 shadow lg:sticky lg:top-4">
        <h2 className="text-xl font-semibold text-slate-800">Venta actual</h2>
        {carrito.length === 0 ? (
          <p className="mt-3 text-slate-500">Busque o toque un producto.</p>
        ) : (
          <ul className="mt-3 divide-y">
            {carrito.map((linea) => (
              <li key={linea.clave} className="flex items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-medium">{linea.nombre}</p>
                  <p className="text-sm text-slate-600">
                    {linea.cantidad} × {formatearLempiras(linea.precio)}
                  </p>
                </div>
                <button
                  onClick={() => setCarrito(quitarDelCarrito(carrito, linea.clave))}
                  className="text-sm text-red-600"
                  aria-label={`Quitar ${linea.nombre}`}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 flex justify-between text-2xl font-bold">
          <span>Total</span>
          <span>{formatearLempiras(totalCarrito(carrito))}</span>
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {(['efectivo', 'transferencia'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMetodo(m)}
              className={`rounded-lg py-2 font-semibold capitalize ${
                metodo === m ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {error && !seleccionado && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {mensaje && <p className="mt-3 text-sm font-semibold text-green-700">{mensaje}</p>}

        <button
          onClick={() => void cobrar()}
          disabled={enviando || carrito.length === 0}
          className="mt-4 w-full rounded-lg bg-green-700 py-4 text-xl font-bold text-white disabled:opacity-40"
        >
          {enviando ? 'Registrando…' : 'Cobrar'}
        </button>
      </aside>

      {seleccionado && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div role="dialog" aria-label={seleccionado.nombre} className="w-full max-w-xs rounded-2xl bg-white p-4 shadow-xl">
            <p className="font-semibold">{seleccionado.nombre}</p>
            <p className="text-sm text-slate-600">
              {seleccionado.variable ? 'Escriba el monto en lempiras' : 'Escriba la cantidad'}
            </p>
            <p className="mt-3 rounded-lg bg-slate-100 p-3 text-right text-3xl font-bold">{teclado || '0'}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {TECLAS.map((tecla) => (
                <button
                  key={tecla}
                  onClick={() => pulsar(tecla)}
                  className="rounded-lg bg-slate-100 py-3 text-xl font-semibold active:bg-slate-200"
                >
                  {tecla}
                </button>
              ))}
            </div>
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setSeleccionado(null)} className="rounded-lg border py-3 font-semibold">
                Cancelar
              </button>
              <button onClick={confirmarTeclado} className="rounded-lg bg-blue-900 py-3 font-semibold text-white">
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

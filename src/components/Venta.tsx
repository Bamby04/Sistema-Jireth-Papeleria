import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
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
}

export interface ServicioVenta {
  id: number
  nombre: string
  tipo_cobro: string
  precio: number
}

interface Props {
  productos: ProductoVenta[]
  servicios: ServicioVenta[]
  onVentaRegistrada: () => void
}

export default function Venta({ productos, servicios, onVentaRegistrada }: Props) {
  const [carrito, setCarrito] = useState<LineaCarrito[]>([])
  const [valores, setValores] = useState<Record<string, string>>({})
  const [metodo, setMetodo] = useState<'efectivo' | 'transferencia'>('efectivo')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  function cambiarValor(clave: string, valor: string) {
    setValores({ ...valores, [clave]: valor })
  }

  function agregar(linea: Omit<LineaCarrito, 'cantidad'>, cantidad: number) {
    setMensaje('')
    setError('')
    try {
      setCarrito(agregarAlCarrito(carrito, linea, cantidad))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo agregar')
    }
  }

  function agregarProducto(producto: ProductoVenta) {
    const clave = `p-${producto.id}`
    agregar(
      { clave, tipo: 'producto', id: producto.id, nombre: producto.nombre, precio: producto.precio, maximo: producto.existencia },
      Number(valores[clave] ?? '1'),
    )
  }

  function agregarServicio(servicio: ServicioVenta) {
    const clave = `s-${servicio.id}`
    if (servicio.tipo_cobro === 'monto_variable') {
      const monto = Number(valores[clave] ?? '')
      if (!(monto > 0)) {
        setError(`Escriba el monto de ${servicio.nombre}`)
        return
      }
      agregar(
        {
          clave: `${clave}-${Date.now()}`,
          tipo: 'servicio',
          id: servicio.id,
          nombre: `${servicio.nombre} (${formatearLempiras(monto)})`,
          precio: monto,
          monto,
        },
        1,
      )
      return
    }
    agregar(
      { clave, tipo: 'servicio', id: servicio.id, nombre: servicio.nombre, precio: servicio.precio },
      Number(valores[clave] ?? '1'),
    )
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
    setValores({})
    setMensaje(`Venta #${data} registrada por ${formatearLempiras(total)}`)
    onVentaRegistrada()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">Productos</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {productos.map((producto) => (
            <li key={producto.id} className="rounded-lg bg-white p-4 shadow-sm">
              <p className="font-medium">{producto.nombre}</p>
              <p className="text-sm text-slate-600">
                {formatearLempiras(producto.precio)} · {producto.existencia} disponibles
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="number"
                  min="1"
                  aria-label={`Cantidad de ${producto.nombre}`}
                  value={valores[`p-${producto.id}`] ?? '1'}
                  onChange={(e) => cambiarValor(`p-${producto.id}`, e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 p-2"
                />
                <button
                  onClick={() => agregarProducto(producto)}
                  disabled={producto.existencia === 0}
                  className="flex-1 rounded-lg bg-blue-900 px-3 py-2 font-semibold text-white disabled:opacity-40"
                >
                  {producto.existencia === 0 ? 'Agotado' : 'Agregar'}
                </button>
              </div>
            </li>
          ))}
        </ul>

        <h2 className="mt-8 text-xl font-semibold text-slate-800">Servicios</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {servicios.map((servicio) => {
            const variable = servicio.tipo_cobro === 'monto_variable'
            return (
              <li key={servicio.id} className="rounded-lg bg-white p-4 shadow-sm">
                <p className="font-medium">{servicio.nombre}</p>
                <p className="text-sm text-slate-600">
                  {variable ? 'Monto que pide el cliente' : formatearLempiras(servicio.precio)}
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder={variable ? 'L' : undefined}
                    aria-label={variable ? `Monto de ${servicio.nombre}` : `Cantidad de ${servicio.nombre}`}
                    value={valores[`s-${servicio.id}`] ?? (variable ? '' : '1')}
                    onChange={(e) => cambiarValor(`s-${servicio.id}`, e.target.value)}
                    className="w-24 rounded-lg border border-slate-300 p-2"
                  />
                  <button
                    onClick={() => agregarServicio(servicio)}
                    className="flex-1 rounded-lg bg-blue-900 px-3 py-2 font-semibold text-white"
                  >
                    Agregar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <aside className="h-fit rounded-xl bg-white p-4 shadow lg:sticky lg:top-4">
        <h2 className="text-xl font-semibold text-slate-800">Venta actual</h2>
        {carrito.length === 0 ? (
          <p className="mt-3 text-slate-500">Agregue productos o servicios.</p>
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

        <p className="mt-4 flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatearLempiras(totalCarrito(carrito))}</span>
        </p>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          Método de pago
          <select
            value={metodo}
            onChange={(e) => setMetodo(e.target.value as 'efectivo' | 'transferencia')}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2"
          >
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </label>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {mensaje && <p className="mt-3 text-sm font-semibold text-green-700">{mensaje}</p>}

        <button
          onClick={() => void cobrar()}
          disabled={enviando || carrito.length === 0}
          className="mt-4 w-full rounded-lg bg-green-700 py-3 text-lg font-bold text-white disabled:opacity-40"
        >
          {enviando ? 'Registrando…' : 'Cobrar'}
        </button>
      </aside>
    </div>
  )
}

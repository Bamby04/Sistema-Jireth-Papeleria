import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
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
import {
  buscarServicioImpresion,
  mensajeImpresora,
  puedeImprimir,
  totalImpresion,
  type ColorImpresion,
  type EstadoImpresora,
  type OpcionesImpresion,
  type ServicioImpresion,
} from '../domain/impresion'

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
  serviciosImpresion: ServicioImpresion[]
  estadoImpresora: EstadoImpresora
  onVentaRegistrada: () => void
}

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']
const TECLAS_HOJAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']

const OPCIONES_INICIALES: OpcionesImpresion = { tipo: 'copia', color: 'bn', tamano: 'carta', caras: 'una' }

const GRUPOS_IMPRESION: { campo: keyof OpcionesImpresion; titulo: string; opciones: [string, string][] }[] = [
  { campo: 'tipo', titulo: 'Tipo', opciones: [['copia', 'Copia'], ['impresion', 'Impresión']] },
  { campo: 'color', titulo: 'Color', opciones: [['bn', 'Blanco y negro'], ['color', 'Color']] },
  { campo: 'tamano', titulo: 'Tamaño', opciones: [['carta', 'Carta'], ['oficio', 'Oficio']] },
  { campo: 'caras', titulo: 'Caras', opciones: [['una', 'Una cara'], ['doble', 'Doble cara']] },
]

export default function Venta({
  productos,
  servicios,
  serviciosImpresion,
  estadoImpresora,
  onVentaRegistrada,
}: Props) {
  const buscadorRef = useRef<HTMLInputElement>(null)
  const [carrito, setCarrito] = useState<LineaCarrito[]>([])
  const [consulta, setConsulta] = useState('')
  const [seleccionado, setSeleccionado] = useState<Articulo | null>(null)
  const [teclado, setTeclado] = useState('')
  const [metodo, setMetodo] = useState<'efectivo' | 'transferencia'>('efectivo')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [imprimiendo, setImprimiendo] = useState(false)
  const [opciones, setOpciones] = useState<OpcionesImpresion>(OPCIONES_INICIALES)
  const [hojas, setHojas] = useState('')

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

  // Deja el cursor listo en el buscador al abrir Vender
  useEffect(() => {
    buscadorRef.current?.focus()
  }, [])

  const resultados = buscar(articulos, consulta)
  const favoritos = articulos.filter((a) => a.favorito)

  const impresoraBloqueada = estadoImpresora === 'no_funciona'
  const servicioElegido = buscarServicioImpresion(serviciosImpresion, opciones)
  const cantidadHojas = Number(hojas)
  const hojasValidas = Number.isInteger(cantidadHojas) && cantidadHojas >= 1
  const subtotalImpresion =
    servicioElegido && hojasValidas ? totalImpresion(servicioElegido.precio, cantidadHojas) : 0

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

  function abrirImpresion() {
    setOpciones(OPCIONES_INICIALES)
    setHojas('')
    setError('')
    setMensaje('')
    setImprimiendo(true)
  }

  function elegirOpcion(campo: keyof OpcionesImpresion, valor: string) {
    setOpciones({ ...opciones, [campo]: valor } as OpcionesImpresion)
    setError('')
  }

  function opcionBloqueada(campo: keyof OpcionesImpresion, valor: string): boolean {
    return campo === 'color' && !puedeImprimir(estadoImpresora, valor as ColorImpresion)
  }

  function pulsarHojas(tecla: string) {
    if (tecla === '⌫') setHojas(hojas.slice(0, -1))
    else if (tecla === 'C') setHojas('')
    else if (hojas.length < 4) setHojas(hojas === '0' ? tecla : hojas + tecla)
  }

  function confirmarImpresion() {
    if (!puedeImprimir(estadoImpresora, opciones.color)) {
      setError(mensajeImpresora(estadoImpresora, null) ?? 'La impresora no está disponible')
      return
    }
    if (!servicioElegido) {
      setError('Esa combinación no tiene precio todavía')
      return
    }
    if (!hojasValidas) {
      setError('Escriba cuántas hojas')
      return
    }
    try {
      setCarrito(
        agregarAlCarrito(
          carrito,
          {
            clave: `s-${servicioElegido.id}`, tipo: 'servicio', id: servicioElegido.id,
            nombre: servicioElegido.nombre, precio: servicioElegido.precio,
          },
          cantidadHojas,
        ),
      )
      setImprimiendo(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo agregar')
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
            ref={buscadorRef}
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

        <button
          onClick={abrirImpresion}
          disabled={impresoraBloqueada || serviciosImpresion.length === 0}
          className="mt-6 w-full rounded-xl bg-blue-900 p-4 text-left text-white shadow hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-600"
        >
          <span className="block text-lg font-bold">🖨️ Impresiones y copias</span>
          <span className="text-sm">
            {impresoraBloqueada ? 'Impresora fuera de servicio' : 'Elegir tipo, color, tamaño y cantidad'}
          </span>
        </button>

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

        {error && !seleccionado && !imprimiendo && <p className="mt-3 text-sm text-red-600">{error}</p>}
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

      {imprimiendo && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-label="Impresiones y copias"
            className="max-h-[95vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl"
          >
            <p className="text-lg font-bold">🖨️ Impresiones y copias</p>
            {estadoImpresora === 'solo_bn' && (
              <p className="mt-1 text-sm font-semibold text-amber-700">🟡 Por ahora solo blanco y negro</p>
            )}

            {GRUPOS_IMPRESION.map((grupo) => (
              <div key={grupo.campo} className="mt-3">
                <p className="text-sm font-semibold text-slate-600">{grupo.titulo}</p>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {grupo.opciones.map(([valor, etiqueta]) => (
                    <button
                      key={valor}
                      onClick={() => elegirOpcion(grupo.campo, valor)}
                      disabled={opcionBloqueada(grupo.campo, valor)}
                      aria-pressed={opciones[grupo.campo] === valor}
                      className={`rounded-lg py-3 font-semibold disabled:opacity-30 ${
                        opciones[grupo.campo] === valor ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {etiqueta}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <p className="mt-3 text-sm font-semibold text-slate-600">Cantidad de hojas</p>
            <p className="mt-1 rounded-lg bg-slate-100 p-3 text-right text-3xl font-bold">{hojas || '0'}</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TECLAS_HOJAS.map((tecla) => (
                <button
                  key={tecla}
                  onClick={() => pulsarHojas(tecla)}
                  className="rounded-lg bg-slate-100 py-3 text-xl font-semibold active:bg-slate-200"
                >
                  {tecla}
                </button>
              ))}
            </div>

            <p className="mt-3 flex justify-between text-lg">
              <span className="text-slate-600">
                {servicioElegido ? `${formatearLempiras(servicioElegido.precio)} c/u` : 'Sin precio'}
              </span>
              <span className="font-bold">{formatearLempiras(subtotalImpresion)}</span>
            </p>

            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setImprimiendo(false)} className="rounded-lg border py-3 font-semibold">
                Cancelar
              </button>
              <button onClick={confirmarImpresion} className="rounded-lg bg-blue-900 py-3 font-semibold text-white">
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
  git switch fix/sonar-limpieza
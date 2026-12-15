import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import { calcularCierreDelDia, type CierreDelDia, type VentaResumen } from '../domain/cierre'

interface VentaDelDia extends VentaResumen {
  id: number
  anulada: boolean
}

interface Props {
  version: number
  esPropietaria: boolean
  onCambio: () => void
}

export default function Cierre({ version, esPropietaria, onCambio }: Props) {
  const [cierre, setCierre] = useState<CierreDelDia | null>(null)
  const [ventas, setVentas] = useState<VentaDelDia[]>([])
  const [error, setError] = useState('')
  const [anulando, setAnulando] = useState<number | null>(null)
  const [motivo, setMotivo] = useState('')
  const motivoRef = useRef<HTMLInputElement>(null)

  // Pone el cursor en el motivo cuando se abre la anulación
  useEffect(() => {
    if (anulando !== null) motivoRef.current?.focus()
  }, [anulando])

  useEffect(() => {
    async function cargar() {
      const hoy = new Date()
      const inicioDelDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
      const { data, error } = await supabase
        .from('ventas')
        .select('id, total, metodo_pago, creado_at, anulada')
        .gte('creado_at', inicioDelDia.toISOString())
        .order('creado_at', { ascending: false })
      if (error) {
        setError('No se pudo cargar el cierre del día')
        return
      }
      const lista = (data ?? []) as VentaDelDia[]
      setVentas(lista)
      setCierre(calcularCierreDelDia(lista.filter((v) => !v.anulada), hoy))
    }
    cargar().catch(() => setError('No se pudo cargar el cierre del día'))
  }, [version])

  async function confirmarAnulacion(id: number) {
    setError('')
    const { error } = await supabase.rpc('anular_venta', { p_venta_id: id, p_motivo: motivo })
    if (error) {
      setError(error.message)
      return
    }
    setAnulando(null)
    setMotivo('')
    onCambio()
  }

  if (!cierre) return <p className="text-slate-600">{error || 'Cargando…'}</p>

  const tarjetas = [
    { titulo: 'Total vendido hoy', valor: formatearLempiras(cierre.totalVendido) },
    { titulo: 'En efectivo', valor: formatearLempiras(cierre.totalEfectivo) },
    { titulo: 'Por transferencia', valor: formatearLempiras(cierre.totalTransferencia) },
    { titulo: 'Ventas realizadas', valor: String(cierre.cantidadVentas) },
    { titulo: 'Ticket promedio', valor: formatearLempiras(cierre.ticketPromedio) },
  ]

  return (
    <div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tarjetas.map((tarjeta) => (
          <li key={tarjeta.titulo} className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-600">{tarjeta.titulo}</p>
            <p className="mt-1 text-2xl font-bold text-blue-900">{tarjeta.valor}</p>
          </li>
        ))}
      </ul>

      {error && <p className="mt-4 text-red-600">{error}</p>}

      <h2 className="mt-8 text-xl font-semibold text-slate-800">Ventas de hoy</h2>
      {ventas.length === 0 ? (
        <p className="mt-2 text-slate-500">Todavía no hay ventas hoy.</p>
      ) : (
        <ul className="mt-3 divide-y rounded-xl bg-white shadow-sm">
          {ventas.map((venta) => (
            <li key={venta.id} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={`font-medium ${venta.anulada ? 'text-slate-400 line-through' : ''}`}>
                    Venta #{venta.id} · {formatearLempiras(venta.total)}
                  </p>
                  <p className="text-sm text-slate-600">
                    {new Date(venta.creado_at).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}
                    {' · '}
                    <span className="capitalize">{venta.metodo_pago}</span>
                    {venta.anulada && ' · ANULADA'}
                  </p>
                </div>
                {esPropietaria && !venta.anulada && anulando !== venta.id && (
                  <button
                    onClick={() => {
                      setAnulando(venta.id)
                      setMotivo('')
                    }}
                    className="rounded-lg border border-red-300 px-3 py-1 text-sm font-semibold text-red-700"
                  >
                    Anular
                  </button>
                )}
              </div>
              {anulando === venta.id && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    type="text"
                    ref={motivoRef}
                    maxLength={200}
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    placeholder="¿Por qué se anula? Ej: se cobró de más"
                    className="flex-1 rounded-lg border border-slate-300 p-2"
                  />
                  <button
                    onClick={() => void confirmarAnulacion(venta.id)}
                    className="rounded-lg bg-red-700 px-3 py-2 font-semibold text-white"
                  >
                    Confirmar
                  </button>
                  <button onClick={() => setAnulando(null)} className="rounded-lg border px-3 py-2">
                    Cancelar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-slate-500">
        Las ventas anuladas no suman al cierre y su mercadería regresa al inventario.
      </p>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import { calcularCierreDelDia, type CierreDelDia, type VentaResumen } from '../domain/cierre'

export default function Cierre({ version }: { version: number }) {
  const [cierre, setCierre] = useState<CierreDelDia | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function cargar() {
      const hoy = new Date()
      const inicioDelDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
      const { data, error } = await supabase
        .from('ventas')
        .select('total, metodo_pago, creado_at')
        .gte('creado_at', inicioDelDia.toISOString())
      if (error) {
        setError('No se pudo cargar el cierre del día')
        return
      }
      setCierre(calcularCierreDelDia((data ?? []) as VentaResumen[], hoy))
    }
    cargar().catch(() => setError('No se pudo cargar el cierre del día'))
  }, [version])

  if (error) return <p className="text-red-600">{error}</p>
  if (!cierre) return <p className="text-slate-600">Cargando…</p>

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
      <p className="mt-4 text-sm text-slate-500">
        La propietaria ve todas las ventas del día; cada empleado ve solo las suyas.
      </p>
    </div>
  )
}

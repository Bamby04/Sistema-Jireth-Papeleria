import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatearLempiras } from '../domain/dinero'
import type { EstadoProducto, ProductoPanel, ServicioPanel } from '../lib/tipos'

interface Props {
  productos: ProductoPanel[]
  servicios: ServicioPanel[]
  esPropietaria: boolean
  onCambio: () => void
}

const ESTADOS: { valor: EstadoProducto; etiqueta: string }[] = [
  { valor: 'disponible', etiqueta: '✅ Disponible' },
  { valor: 'agotado', etiqueta: '⛔ Agotado' },
  { valor: 'proximamente', etiqueta: '🕐 Próximamente' },
]

function estaBajoDeStock(producto: ProductoPanel): boolean {
  return producto.existencia <= producto.stock_minimo
}

export default function Inventario({ productos, servicios, esPropietaria, onCambio }: Props) {
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')

  async function guardar(tabla: 'productos' | 'servicios', id: number, datos: Record<string, unknown>) {
    setAviso('')
    setError('')
    const { error } = await supabase.from(tabla).update(datos).eq('id', id)
    if (error) {
      setError(`No se pudo guardar: ${error.message}`)
      return
    }
    setAviso('Guardado ✓')
    onCambio()
  }

  function guardarNumero(
    tabla: 'productos' | 'servicios',
    id: number,
    campo: 'precio' | 'existencia',
    texto: string,
    actual: number,
  ) {
    const numero = Number(texto)
    const valido = campo === 'existencia' ? Number.isInteger(numero) && numero >= 0 : numero >= 0
    if (texto.trim() === '' || !valido) {
      setError(campo === 'precio' ? 'El precio debe ser 0 o mayor' : 'La existencia debe ser un número entero')
      return
    }
    if (numero !== actual) void guardar(tabla, id, { [campo]: numero })
  }

  if (!esPropietaria) {
    return (
      <ul className="grid gap-3 md:grid-cols-2">
        {productos.map((producto) => (
          <li key={producto.id} className="rounded-lg bg-white p-4 shadow-sm">
            <p className="font-medium">{producto.nombre}</p>
            <p className="text-slate-600">
              {formatearLempiras(producto.precio)} · {producto.existencia} en existencia
            </p>
            {estaBajoDeStock(producto) && <p className="mt-1 text-sm font-semibold text-amber-700">⚠ Stock bajo</p>}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div>
      <p className="text-sm text-slate-600">Escriba el número y toque afuera para guardar.</p>
      {aviso && <p className="mt-2 text-sm font-semibold text-green-700">{aviso}</p>}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <h2 className="mt-4 text-xl font-semibold text-slate-800">Productos</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {productos.map((producto) => (
          <li key={producto.id} className="rounded-lg bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{producto.nombre}</p>
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={producto.favorito}
                  onChange={(e) => void guardar('productos', producto.id, { favorito: e.target.checked })}
                />
                ⭐
              </label>
            </div>
            {estaBajoDeStock(producto) && <p className="text-sm font-semibold text-amber-700">⚠ Stock bajo</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-sm text-slate-600">
                Precio (L)
                <input
                  key={`precio-${producto.id}-${producto.precio}`}
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={producto.precio}
                  onBlur={(e) => guardarNumero('productos', producto.id, 'precio', e.target.value, producto.precio)}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-base text-slate-900"
                />
              </label>
              <label className="text-sm text-slate-600">
                Existencia
                <input
                  key={`existencia-${producto.id}-${producto.existencia}`}
                  type="number"
                  min="0"
                  defaultValue={producto.existencia}
                  onBlur={(e) =>
                    guardarNumero('productos', producto.id, 'existencia', e.target.value, producto.existencia)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-base text-slate-900"
                />
              </label>
            </div>
            <select
              value={producto.estado}
              onChange={(e) => void guardar('productos', producto.id, { estado: e.target.value })}
              aria-label={`Estado de ${producto.nombre}`}
              className="mt-2 w-full rounded-lg border border-slate-300 p-2"
            >
              {ESTADOS.map((estado) => (
                <option key={estado.valor} value={estado.valor}>
                  {estado.etiqueta}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xl font-semibold text-slate-800">Servicios</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {servicios.map((servicio) => (
          <li
            key={servicio.id}
            className={`rounded-lg p-4 shadow-sm ${servicio.pausado ? 'bg-amber-50' : 'bg-white'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{servicio.nombre}</p>
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={servicio.favorito}
                  onChange={(e) => void guardar('servicios', servicio.id, { favorito: e.target.checked })}
                />
                ⭐
              </label>
            </div>
            {servicio.tipo_cobro === 'monto_variable' ? (
              <p className="mt-2 text-sm text-slate-600">Monto que pide el cliente</p>
            ) : (
              <label className="mt-2 block text-sm text-slate-600">
                Precio (L)
                <input
                  key={`sprecio-${servicio.id}-${servicio.precio}`}
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={servicio.precio}
                  onBlur={(e) => guardarNumero('servicios', servicio.id, 'precio', e.target.value, servicio.precio)}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-base text-slate-900"
                />
              </label>
            )}
            <label className="mt-3 flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={servicio.pausado}
                onChange={(e) => void guardar('servicios', servicio.id, { pausado: e.target.checked })}
              />
              Sin servicio por ahora
            </label>
            {servicio.pausado && (
              <input
                key={`motivo-${servicio.id}-${servicio.motivo_pausa ?? ''}`}
                type="text"
                maxLength={120}
                placeholder="Motivo, por ejemplo: impresora en reparación"
                defaultValue={servicio.motivo_pausa ?? ''}
                onBlur={(e) => {
                  if (e.target.value !== (servicio.motivo_pausa ?? '')) {
                    void guardar('servicios', servicio.id, { motivo_pausa: e.target.value || null })
                  }
                }}
                className="mt-2 w-full rounded-lg border border-slate-300 p-2"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

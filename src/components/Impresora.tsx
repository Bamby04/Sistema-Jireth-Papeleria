import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { EstadoImpresora } from '../domain/impresion'
import type { ImpresoraPanel } from '../lib/tipos'

interface Props {
  impresora: ImpresoraPanel
  onCambio: () => void
}

const OPCIONES: { valor: EstadoImpresora; etiqueta: string; activo: string }[] = [
  { valor: 'funciona', etiqueta: '🟢 Funciona', activo: 'bg-green-600 text-white' },
  { valor: 'solo_bn', etiqueta: '🟡 Solo B/N', activo: 'bg-amber-500 text-white' },
  { valor: 'no_funciona', etiqueta: '🔴 No funciona', activo: 'bg-red-600 text-white' },
]

export default function Impresora({ impresora, onCambio }: Props) {
  const [error, setError] = useState('')

  async function guardar(datos: Partial<ImpresoraPanel>) {
    setError('')
    const { error } = await supabase.from('impresora').update(datos).eq('id', 1)
    if (error) {
      setError('No se pudo cambiar el estado de la impresora')
      return
    }
    onCambio()
  }

  function cambiarEstado(estado: EstadoImpresora) {
    if (estado === impresora.estado) return
    void guardar(estado === 'funciona' ? { estado, motivo: null } : { estado })
  }

  return (
    <div className="mt-4 rounded-lg bg-white p-3 shadow-sm">
      <p className="font-semibold text-slate-800">🖨️ Impresora</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {OPCIONES.map((opcion) => (
          <button
            key={opcion.valor}
            onClick={() => cambiarEstado(opcion.valor)}
            aria-pressed={impresora.estado === opcion.valor}
            className={`rounded-lg px-4 py-2 font-semibold ${
              impresora.estado === opcion.valor ? opcion.activo : 'bg-slate-100 text-slate-700'
            }`}
          >
            {opcion.etiqueta}
          </button>
        ))}
      </div>
      {impresora.estado !== 'funciona' && (
        <input
          key={`motivo-${impresora.motivo ?? ''}`}
          type="text"
          maxLength={120}
          placeholder="Motivo, por ejemplo: sin tinta de color"
          defaultValue={impresora.motivo ?? ''}
          onBlur={(e) => {
            if (e.target.value !== (impresora.motivo ?? '')) void guardar({ motivo: e.target.value || null })
          }}
          className="mt-2 w-full rounded-lg border border-slate-300 p-2"
        />
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}

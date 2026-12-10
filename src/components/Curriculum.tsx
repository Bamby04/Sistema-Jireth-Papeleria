import { useState, type ChangeEvent } from 'react'
import HojaCurriculum from './HojaCurriculum'
import {
  LIMITES,
  curriculumVacio,
  estudioVacio,
  experienciaVacia,
  fotoValida,
  nombreArchivoPdf,
  puedeImprimirCurriculum,
  referenciaVacia,
  validarCurriculum,
  type DatosCurriculum,
  type Estudio,
  type Experiencia,
  type Plantilla,
  type Referencia,
} from '../domain/curriculum'
import type { EstadoImpresora } from '../domain/impresion'

interface Props {
  estadoImpresora: EstadoImpresora
}

type CampoTexto = 'nombre' | 'profesion' | 'telefono' | 'correo' | 'direccion' | 'perfil' | 'habilidades'

const PLANTILLAS: { valor: Plantilla; etiqueta: string }[] = [
  { valor: 'clasica', etiqueta: 'Clásica' },
  { valor: 'moderna', etiqueta: 'Moderna' },
  { valor: 'sencilla', etiqueta: 'Sencilla' },
]

const ENTRADA = 'mt-1 w-full rounded-lg border border-slate-300 p-2 text-base'

interface CampoProps {
  etiqueta: string
  valor: string
  onCambio: (valor: string) => void
  multilinea?: boolean
  placeholder?: string
  maximo?: number
}

function Campo({ etiqueta, valor, onCambio, multilinea, placeholder, maximo = 120 }: CampoProps) {
  return (
    <label className="block text-sm text-slate-600">
      {etiqueta}
      {multilinea ? (
        <textarea
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          placeholder={placeholder}
          maxLength={maximo}
          rows={3}
          className={ENTRADA}
        />
      ) : (
        <input
          type="text"
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          placeholder={placeholder}
          maxLength={maximo}
          className={ENTRADA}
        />
      )}
    </label>
  )
}

export default function Curriculum({ estadoImpresora }: Props) {
  const [datos, setDatos] = useState<DatosCurriculum>(curriculumVacio)
  const [plantilla, setPlantilla] = useState<Plantilla>('clasica')
  const [foto, setFoto] = useState<string | null>(null)
  const [errores, setErrores] = useState<string[]>([])
  const [generando, setGenerando] = useState(false)

  const puedeImprimir = puedeImprimirCurriculum(estadoImpresora)

  function cambiar(campo: CampoTexto, valor: string) {
    setDatos((actual) => ({ ...actual, [campo]: valor }))
  }

  function cambiarExperiencia(indice: number, campo: keyof Experiencia, valor: string) {
    setDatos((actual) => ({
      ...actual,
      experiencia: actual.experiencia.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)),
    }))
  }

  function cambiarEstudio(indice: number, campo: keyof Estudio, valor: string) {
    setDatos((actual) => ({
      ...actual,
      estudios: actual.estudios.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)),
    }))
  }

  function cambiarReferencia(indice: number, campo: keyof Referencia, valor: string) {
    setDatos((actual) => ({
      ...actual,
      referencias: actual.referencias.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)),
    }))
  }

  function quitar(lista: 'experiencia' | 'estudios' | 'referencias', indice: number) {
    setDatos((actual) => ({ ...actual, [lista]: actual[lista].filter((_, i) => i !== indice) }))
  }

  function elegirFoto(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    const problema = fotoValida(archivo.type, archivo.size)
    if (problema) {
      setErrores([problema])
      return
    }
    // La foto se queda solo en esta pantalla: no se sube a ningún servidor
    const lector = new FileReader()
    lector.onload = () => {
      if (typeof lector.result === 'string') setFoto(lector.result)
    }
    lector.readAsDataURL(archivo)
    setErrores([])
  }

  function revisar(): boolean {
    const encontrados = validarCurriculum(datos)
    setErrores(encontrados)
    return encontrados.length === 0
  }

  function imprimir() {
    if (!puedeImprimir || !revisar()) return
    window.print()
  }

    async function guardarPdf() {
    if (!revisar()) return
    const hoja = document.getElementById('hoja-curriculum')
    if (!hoja) return
    setGenerando(true)
    try {
      // Se cargan solo cuando se usan, para que el sistema abra más rápido
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')])
      const lienzo = await html2canvas(hoja, { scale: 2, backgroundColor: '#ffffff' })
      const pdf = new jsPDF({ unit: 'pt', format: 'letter' })
      const anchoPagina = pdf.internal.pageSize.getWidth()
      const altoPagina = pdf.internal.pageSize.getHeight()
      const altoImagen = (lienzo.height * anchoPagina) / lienzo.width
      const imagen = lienzo.toDataURL('image/jpeg', 0.95)
      let posicion = 0
      pdf.addImage(imagen, 'JPEG', 0, posicion, anchoPagina, altoImagen)
      while (altoImagen + posicion > altoPagina + 1) {
        posicion -= altoPagina
        pdf.addPage()
        pdf.addImage(imagen, 'JPEG', 0, posicion, anchoPagina, altoImagen)
      }
      pdf.save(nombreArchivoPdf(datos.nombre))
    } catch {
      setErrores(['No se pudo crear el PDF. Intente de nuevo.'])
    } finally {
      setGenerando(false)
    }
  }

  function nuevo() {
    if (!window.confirm('¿Borrar todos los datos y empezar un currículum nuevo?')) return
    setDatos(curriculumVacio())
    setFoto(null)
    setErrores([])
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[26rem_1fr]">
      <div className="no-imprimir space-y-4">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-800">Plantilla</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {PLANTILLAS.map((opcion) => (
              <button
                key={opcion.valor}
                onClick={() => setPlantilla(opcion.valor)}
                aria-pressed={plantilla === opcion.valor}
                className={`rounded-lg py-2 font-semibold ${
                  plantilla === opcion.valor ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {opcion.etiqueta}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-800">Datos personales</p>
          <Campo etiqueta="Nombre completo *" valor={datos.nombre} onCambio={(v) => cambiar('nombre', v)} />
          <Campo
            etiqueta="Profesión u oficio"
            valor={datos.profesion}
            onCambio={(v) => cambiar('profesion', v)}
            placeholder="Ej.: Bachiller en Computación"
          />
          <div className="grid grid-cols-2 gap-2">
            <Campo etiqueta="Teléfono" valor={datos.telefono} onCambio={(v) => cambiar('telefono', v)} maximo={20} />
            <Campo etiqueta="Correo" valor={datos.correo} onCambio={(v) => cambiar('correo', v)} />
          </div>
          <Campo etiqueta="Dirección" valor={datos.direccion} onCambio={(v) => cambiar('direccion', v)} />
          <label className="block text-sm text-slate-600">
            Foto (opcional)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={elegirFoto} className="mt-1 block" />
          </label>
          {foto && (
            <button onClick={() => setFoto(null)} className="text-sm text-red-600">
              Quitar foto
            </button>
          )}
          <Campo
            etiqueta="Perfil"
            valor={datos.perfil}
            onCambio={(v) => cambiar('perfil', v)}
            multilinea
            maximo={600}
            placeholder="Persona responsable, puntual y con ganas de aprender…"
          />
          <Campo
            etiqueta="Habilidades (separadas por coma)"
            valor={datos.habilidades}
            onCambio={(v) => cambiar('habilidades', v)}
            multilinea
            maximo={400}
            placeholder="Excel, Word, Atención al cliente"
          />
        </div>

        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-800">Experiencia laboral</p>
          {datos.experiencia.map((item, indice) => (
            <div key={indice} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <Campo etiqueta="Puesto" valor={item.puesto} onCambio={(v) => cambiarExperiencia(indice, 'puesto', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Campo etiqueta="Empresa" valor={item.empresa} onCambio={(v) => cambiarExperiencia(indice, 'empresa', v)} />
                <Campo
                  etiqueta="Periodo"
                  valor={item.periodo}
                  onCambio={(v) => cambiarExperiencia(indice, 'periodo', v)}
                  placeholder="2022 - 2024"
                />
              </div>
              <Campo
                etiqueta="Funciones"
                valor={item.descripcion}
                onCambio={(v) => cambiarExperiencia(indice, 'descripcion', v)}
                multilinea
                maximo={400}
              />
                          <button
              onClick={() => void guardarPdf()}
              disabled={generando}
              className="rounded-lg bg-blue-900 py-3 font-bold text-white disabled:opacity-50"
            >
              {generando ? 'Creando…' : '📄 Guardar PDF'}
            </button>
            </div>
          ))}
          {datos.experiencia.length < LIMITES.experiencia && (
            <button
              onClick={() => setDatos((a) => ({ ...a, experiencia: [...a.experiencia, experienciaVacia()] }))}
              className="rounded-lg bg-slate-100 px-3 py-2 font-semibold"
            >
              + Agregar experiencia
            </button>
          )}
        </div>

        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-800">Estudios</p>
          {datos.estudios.map((item, indice) => (
            <div key={indice} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <Campo etiqueta="Título" valor={item.titulo} onCambio={(v) => cambiarEstudio(indice, 'titulo', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Campo
                  etiqueta="Institución"
                  valor={item.institucion}
                  onCambio={(v) => cambiarEstudio(indice, 'institucion', v)}
                />
                <Campo etiqueta="Periodo" valor={item.periodo} onCambio={(v) => cambiarEstudio(indice, 'periodo', v)} />
              </div>
              <button onClick={() => quitar('estudios', indice)} className="text-sm text-red-600">
                Quitar
              </button>
            </div>
          ))}
          {datos.estudios.length < LIMITES.estudios && (
            <button
              onClick={() => setDatos((a) => ({ ...a, estudios: [...a.estudios, estudioVacio()] }))}
              className="rounded-lg bg-slate-100 px-3 py-2 font-semibold"
            >
              + Agregar estudio
            </button>
          )}
        </div>

        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-800">Referencias</p>
          {datos.referencias.map((item, indice) => (
            <div key={indice} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <Campo etiqueta="Nombre" valor={item.nombre} onCambio={(v) => cambiarReferencia(indice, 'nombre', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Campo
                  etiqueta="Relación"
                  valor={item.relacion}
                  onCambio={(v) => cambiarReferencia(indice, 'relacion', v)}
                  placeholder="Ex jefe, maestro…"
                />
                <Campo
                  etiqueta="Teléfono"
                  valor={item.telefono}
                  onCambio={(v) => cambiarReferencia(indice, 'telefono', v)}
                  maximo={20}
                />
              </div>
              <button onClick={() => quitar('referencias', indice)} className="text-sm text-red-600">
                Quitar
              </button>
            </div>
          ))}
          {datos.referencias.length < LIMITES.referencias && (
            <button
              onClick={() => setDatos((a) => ({ ...a, referencias: [...a.referencias, referenciaVacia()] }))}
              className="rounded-lg bg-slate-100 px-3 py-2 font-semibold"
            >
              + Agregar referencia
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="no-imprimir sticky top-0 z-10 mb-4 rounded-xl bg-white p-4 shadow-sm">
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={imprimir}
              disabled={!puedeImprimir}
              className="rounded-lg bg-green-700 py-3 font-bold text-white disabled:bg-slate-300 disabled:text-slate-600"
            >
              🖨️ Imprimir
            </button>
            <button onClick={guardarPdf} className="rounded-lg bg-blue-900 py-3 font-bold text-white">
              📄 Guardar PDF
            </button>
            <button onClick={nuevo} className="rounded-lg border border-slate-300 py-3 font-semibold">
              Nuevo
            </button>
          </div>
          {!puedeImprimir && (
            <p className="mt-2 text-sm font-semibold text-red-700">
              🔴 La impresora no funciona. Puede guardar el PDF y enviarlo por WhatsApp.
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Guardar PDF descarga el archivo directo para enviarlo por WhatsApp. Los datos no se guardan en el sistema.
            Cobre en Vender: Currículum + hojas impresas..
          </p>
          {errores.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm text-red-600">
              {errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="overflow-x-auto">
          <HojaCurriculum datos={datos} plantilla={plantilla} foto={foto} />
        </div>
      </div>
    </div>
  )
}

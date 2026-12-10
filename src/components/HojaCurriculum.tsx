import { entradasLlenas, separarHabilidades, type DatosCurriculum, type Plantilla } from '../domain/curriculum'

interface Props {
  datos: DatosCurriculum
  plantilla: Plantilla
  foto: string | null
}

const ESTILOS: Record<Plantilla, { hoja: string; titulo: string; seccion: string; acento: string }> = {
  clasica: {
    hoja: 'font-serif text-slate-900',
    titulo: 'text-center',
    seccion: 'border-b-2 border-slate-800 pb-1 text-base font-bold uppercase tracking-wide',
    acento: 'text-slate-700',
  },
  moderna: {
    hoja: 'font-sans text-slate-800',
    titulo: '',
    seccion: 'text-base font-bold uppercase tracking-wide text-blue-900',
    acento: 'text-blue-900',
  },
  sencilla: {
    hoja: 'font-sans text-slate-900',
    titulo: '',
    seccion: 'text-base font-semibold text-slate-900',
    acento: 'text-slate-600',
  },
}

export default function HojaCurriculum({ datos, plantilla, foto }: Props) {
  const estilo = ESTILOS[plantilla]
  const experiencia = entradasLlenas(datos.experiencia)
  const estudios = entradasLlenas(datos.estudios)
  const referencias = entradasLlenas(datos.referencias)
  const habilidades = separarHabilidades(datos.habilidades)
  const contacto = [datos.telefono, datos.correo, datos.direccion].filter((dato) => dato.trim())

  const fotoCuadro = foto ? (
    <img
      src={foto}
      alt={`Foto de ${datos.nombre || 'la persona'}`}
      className={`h-28 w-28 object-cover ${plantilla === 'moderna' ? 'rounded-full border-4 border-white' : 'rounded-md'}`}
    />
  ) : null

  const seccionPerfil = datos.perfil.trim() && (
    <section className="mt-5">
      <h3 className={estilo.seccion}>Perfil</h3>
      <p className="mt-2 whitespace-pre-line leading-relaxed">{datos.perfil}</p>
    </section>
  )

  const seccionExperiencia = experiencia.length > 0 && (
    <section className="mt-5">
      <h3 className={estilo.seccion}>Experiencia laboral</h3>
      {experiencia.map((item, indice) => (
        <div key={indice} className="mt-3">
          <p className="font-bold">{item.puesto}</p>
          <p className={estilo.acento}>
            {[item.empresa, item.periodo].filter((dato) => dato.trim()).join(' · ')}
          </p>
          {item.descripcion.trim() && <p className="mt-1 whitespace-pre-line">{item.descripcion}</p>}
        </div>
      ))}
    </section>
  )

  const seccionEstudios = estudios.length > 0 && (
    <section className="mt-5">
      <h3 className={estilo.seccion}>Estudios</h3>
      {estudios.map((item, indice) => (
        <div key={indice} className="mt-3">
          <p className="font-bold">{item.titulo}</p>
          <p className={estilo.acento}>
            {[item.institucion, item.periodo].filter((dato) => dato.trim()).join(' · ')}
          </p>
        </div>
      ))}
    </section>
  )

  const seccionHabilidades = habilidades.length > 0 && (
    <section className="mt-5">
      <h3 className={estilo.seccion}>Habilidades</h3>
      <ul className="mt-2 list-disc pl-5">
        {habilidades.map((habilidad) => (
          <li key={habilidad}>{habilidad}</li>
        ))}
      </ul>
    </section>
  )

  const seccionReferencias = referencias.length > 0 && (
    <section className="mt-5">
      <h3 className={estilo.seccion}>Referencias</h3>
      {referencias.map((item, indice) => (
        <div key={indice} className="mt-2">
          <p className="font-bold">{item.nombre}</p>
          <p className={estilo.acento}>
            {[item.relacion, item.telefono].filter((dato) => dato.trim()).join(' · ')}
          </p>
        </div>
      ))}
    </section>
  )

  if (plantilla === 'moderna') {
    return (
      <article id="hoja-curriculum" className={`hoja-carta flex bg-white text-[13px] shadow-lg ${estilo.hoja}`}>
        <aside className="w-[34%] bg-blue-900 p-6 text-white">
          {fotoCuadro && <div className="mb-4 flex justify-center">{fotoCuadro}</div>}
          {contacto.length > 0 && (
            <section>
              <h3 className="text-sm font-bold uppercase tracking-wide">Contacto</h3>
              {contacto.map((dato) => (
                <p key={dato} className="mt-1 break-words">
                  {dato}
                </p>
              ))}
            </section>
          )}
          {habilidades.length > 0 && (
            <section className="mt-6">
              <h3 className="text-sm font-bold uppercase tracking-wide">Habilidades</h3>
              <ul className="mt-1 list-disc pl-4">
                {habilidades.map((habilidad) => (
                  <li key={habilidad}>{habilidad}</li>
                ))}
              </ul>
            </section>
          )}
        </aside>
        <div className="flex-1 p-8">
          <h2 className="text-3xl font-bold text-blue-900">{datos.nombre || 'Nombre completo'}</h2>
          {datos.profesion.trim() && <p className="text-lg text-slate-600">{datos.profesion}</p>}
          {seccionPerfil}
          {seccionExperiencia}
          {seccionEstudios}
          {seccionReferencias}
        </div>
      </article>
    )
  }

  return (
    <article id="hoja-curriculum" className={`hoja-carta bg-white p-10 text-[13px] shadow-lg ${estilo.hoja}`}>
      <header className={`flex items-center gap-5 ${plantilla === 'clasica' ? 'flex-col' : ''}`}>
        {fotoCuadro}
        <div className={estilo.titulo}>
          <h2 className="text-3xl font-bold">{datos.nombre || 'Nombre completo'}</h2>
          {datos.profesion.trim() && <p className={`text-lg ${estilo.acento}`}>{datos.profesion}</p>}
          {contacto.length > 0 && <p className={`mt-1 ${estilo.acento}`}>{contacto.join(' · ')}</p>}
        </div>
      </header>
      {seccionPerfil}
      {seccionExperiencia}
      {seccionEstudios}
      {seccionHabilidades}
      {seccionReferencias}
    </article>
  )
}

import { Link } from 'react-router-dom'

export default function NoEncontrado() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-8 text-center">
      <h1 className="text-6xl font-bold text-blue-900">404</h1>
      <p className="mt-2 text-slate-600">La página que buscas no existe.</p>
      <Link to="/" className="mt-6 rounded-lg bg-blue-900 px-5 py-3 text-white">
        Volver al inicio
      </Link>
    </main>
  )
}
import { Link } from 'react-router-dom'

export default function Inicio() {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-blue-900">Ciber &amp; Papelería Jireht</h1>
      <p className="mt-2 text-slate-600">
        Sistema de ventas, inventario y servicios · San Manuel, Cortés
      </p>
      <Link
        to="/login"
        className="mt-6 inline-block rounded-lg bg-blue-900 px-5 py-3 font-semibold text-white"
      >
        Iniciar sesión
      </Link>
    </main>
  )
}
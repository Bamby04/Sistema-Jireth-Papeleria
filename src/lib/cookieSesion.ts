const NOMBRE = 'jireht_sesion'

/** Marca en una cookie que hay sesión, para que Vercel deje pasar a /admin. */
export function marcarSesion(activa: boolean): void {
  if (activa) {
    document.cookie = `${NOMBRE}=1; Path=/; Max-Age=604800; SameSite=Lax; Secure`
  } else {
    document.cookie = `${NOMBRE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`
  }
}

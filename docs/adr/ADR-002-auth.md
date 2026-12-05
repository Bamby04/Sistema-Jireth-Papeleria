# ADR-002: Usar Supabase Auth con roles propietaria y empleado protegidos con RLS

- Estado: Aceptada
- Fecha: 2026-12-04

## Contexto

En el negocio trabajan la propietaria y empleados. Todos registran
ventas, pero solo la propietaria debe cambiar precios, ver reportes de
ganancias y administrar usuarios. Ocultar botones en la pantalla no
basta, porque alguien podría consultar la base de datos directamente.

## Decisión

Usar Supabase Auth para el inicio de sesión con correo y contraseña.
Cada usuario tiene un perfil con rol `propietaria` o `empleado`. Las
reglas de acceso se aplican en la base de datos con políticas RLS, y la
interfaz solo muestra lo que el rol permite.

## Consecuencias

- A favor: la seguridad no depende del navegador; aunque se salten la
  pantalla, la base de datos rechaza lo que no corresponde.
- A favor: no hay que programar ni guardar contraseñas manualmente.
- En contra: las políticas RLS son más difíciles de escribir y probar.
- En contra: si la propietaria olvida su contraseña depende del correo
  de recuperación.
  
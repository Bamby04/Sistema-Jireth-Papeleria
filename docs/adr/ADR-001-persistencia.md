# ADR-001: Usar Supabase (Postgres gestionado) en vez de un servidor propio

- Estado: Aceptada
- Fecha: 2026-12-04

## Contexto

El negocio necesita guardar productos, servicios, ventas y usuarios, y
consultarlos desde más de un dispositivo. No hay presupuesto para un
servidor ni una persona que lo mantenga, y la propietaria no tiene
conocimientos técnicos. Guardar los datos solo en el navegador
(localStorage) haría que se pierdan al cambiar de equipo o borrar el
historial.

## Decisión

Usar Supabase, que ofrece PostgreSQL gestionado, autenticación y
políticas de seguridad por fila (RLS), en su capa gratuita. La app
React se conecta directamente con la librería oficial de Supabase.

## Consecuencias

- A favor: sin costo inicial, sin servidor que mantener, respaldos
  automáticos y acceso desde cualquier dispositivo.
- A favor: PostgreSQL permite relaciones, índices y reglas de acceso reales.
- En contra: depende de internet y de un servicio externo.
- En contra: la capa gratuita tiene límites de espacio y pausa el
  proyecto si pasa muchos días sin uso.
- Mitigación: la app será PWA para seguir abriendo sin conexión, y se
  podrá exportar la base de datos.
  
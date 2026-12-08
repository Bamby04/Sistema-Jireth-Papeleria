# Ciber & Papelería Jireht · Sistema de gestión

Sistema web de ventas, inventario y servicios para **Inversiones Jireht**, un ciber y papelería de San Manuel, Cortés, Honduras. Lo usan la propietaria y sus empleados desde la computadora del negocio o desde el teléfono.

🌐 **Producción:** <https://sistema-jireth.vercel.app>

Código de verificación: LEARN-CAP-D6F92E4B

## Problema que resuelve

El negocio llevaba las ventas y el inventario a mano. Eso causaba errores al sumar, productos agotados sin aviso y ninguna forma rápida de saber cuánto se vendió en el día. El sistema centraliza productos, servicios y ventas, calcula los totales en lempiras y avisa cuando un producto tiene poca existencia.

## Funcionalidades

- Inicio de sesión con roles: **propietaria** y **empleado**
- Panel privado con productos, precios y existencias reales
- Alerta de **stock bajo**
- Cálculo de precios de servicios: por unidad (impresiones), precio fijo (currículum) y monto variable (recargas)
- **Cierre del día**: total vendido, separado en efectivo y transferencia, y ticket promedio
- App instalable (**PWA**) que abre aunque falle el internet

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS |
| Base de datos y login | Supabase (PostgreSQL + Auth + RLS) |
| Hosting | Vercel |
| Pruebas | Vitest (cobertura con v8) |
| Calidad | ESLint + SonarCloud |
| CI | GitHub Actions |

## Arquitectura

Las reglas del negocio viven en `src/domain` y no dependen de pantallas ni de la base de datos, así que se prueban de forma aislada. Ver [docs/arquitectura.md](docs/arquitectura.md) y las decisiones en [docs/adr](docs/adr).

```text
src/domain      reglas de negocio (dinero, ventas, servicios, inventario, cierre)
src/pages       pantallas (inicio, login, panel)
src/lib         conexión con Supabase y sesión
supabase/       migraciones SQL del esquema, datos y seguridad
tests/          pruebas unitarias
```

## Cómo ejecutarlo

1. Clonar el repositorio e instalar dependencias: `npm install`
2. Crear `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (no se suben al repo)
3. Iniciar: `npm run dev`

| Comando | Para qué |
| --- | --- |
| `npm test` | Pruebas unitarias |
| `npm run coverage` | Pruebas con reporte de cobertura |
| `npm run lint` | Revisión de estilo |
| `npm run build` | Compilación para producción |

## Calidad y seguridad

- 26 pruebas unitarias, 100 % de cobertura de líneas en la capa de dominio
- SonarCloud: quality gate aprobado, 0 bugs, 0 vulnerabilidades, 0 code smells
- Pipeline de CI en cada pull request: lint, pruebas, build y análisis de SonarCloud
- Políticas RLS en todas las tablas: sin sesión no se leen datos
- `/admin` redirige al login desde el servidor
- Headers de seguridad: CSP, X-Frame-Options, nosniff
- Registro público desactivado: solo la propietaria crea cuentas
- Sin llaves ni contraseñas en el repositorio

## Uso de IA

Me apoyé en un asistente de IA (Claude) como guía para explicar conceptos y proponer borradores de código. Yo definí los requisitos con la clienta, escribí y revisé cada archivo, hice todos los commits y verifiqué cada cambio con pruebas, el pipeline y la app en producción.

## Autor

William Saavedra · Ingeniería de Software II

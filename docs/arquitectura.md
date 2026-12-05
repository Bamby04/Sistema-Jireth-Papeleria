# Arquitectura · Sistema de gestión Jireht

Sistema de ventas, inventario y servicios para Ciber & Papelería Jireht
(San Manuel, Cortés). Lo usan la propietaria y los empleados desde una
computadora o un teléfono con navegador.

## Nivel 1 · Contexto

```mermaid
flowchart LR
    propietaria["👩 Propietaria<br/>Ve ventas, inventario y reportes"]
    empleado["🧑 Empleado<br/>Registra ventas y servicios"]
    sistema["Sistema Jireht<br/>Aplicación web"]
    supabase["Supabase<br/>Base de datos y autenticación"]

    propietaria -->|Usa| sistema
    empleado -->|Usa| sistema
    sistema -->|Lee y guarda datos| supabase
```

## Nivel 2 · Contenedores

```mermaid
flowchart TB
    subgraph navegador["Navegador (PC o teléfono)"]
        app["App React + TypeScript<br/>Vite y Tailwind CSS"]
        dominio["Capa de dominio<br/>src/domain: reglas de dinero, ventas y servicios"]
        app --> dominio
    end

    subgraph supabase["Supabase"]
        auth["Supabase Auth<br/>Inicio de sesión"]
        db[("PostgreSQL<br/>con políticas RLS")]
    end

    vercel["Vercel<br/>Hosting HTTPS"]

    vercel -->|Entrega la app| app
    app -->|Inicia sesión| auth
    app -->|Consultas| db
```

## Capas del código

| Carpeta | Responsabilidad | Estado |
|---|---|---|
| `src/domain` | Reglas del negocio puras, sin pantallas ni base de datos | Implementado |
| `tests` | Pruebas unitarias con Vitest | Implementado |
| `src/` (pantallas) | Venta, inventario y reportes | Planeado |
| Supabase | Datos, usuarios y permisos | Planeado |

Las reglas del negocio viven separadas de las pantallas para poder probarlas
sin abrir el navegador ni conectarse a la base de datos.

## Decisiones

- [ADR-001 · Persistencia](adr/ADR-001-persistencia.md)
- [ADR-002 · Autenticación y roles](adr/ADR-002-auth.md)

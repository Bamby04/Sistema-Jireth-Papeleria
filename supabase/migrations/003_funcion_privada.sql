-- Seguridad: es_propietaria() no debe estar expuesta en la API pública.
-- Se mueve a un esquema privado que Supabase no publica por REST.
-- Las políticas RLS siguen funcionando porque guardan la referencia a la función.

create schema if not exists privado;

alter function public.es_propietaria() set schema privado;

-- Nadie anónimo puede ejecutarla; solo los usuarios con sesión (para evaluar RLS)
revoke all on function privado.es_propietaria() from public, anon;
grant usage on schema privado to authenticated;
grant execute on function privado.es_propietaria() to authenticated;

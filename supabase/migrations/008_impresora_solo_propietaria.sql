-- 008: solo la propietaria cambia el estado de la impresora

drop policy if exists "impresora_cambiar" on public.impresora;
create policy "impresora_cambiar" on public.impresora
  for update to authenticated
  using ((select privado.es_propietaria()))
  with check ((select privado.es_propietaria()));

-- Las impresiones viejas sueltas ya están dentro del botón de impresiones
update public.servicios
set activo = false
where grupo is null
  and nombre ilike 'impresi%';
  
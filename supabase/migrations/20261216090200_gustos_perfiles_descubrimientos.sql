-- Gustos, perfil (Preferencia) y Discoteca de cada usuario de Liner.
-- Ver GLOSSARY.md y docs/adr/0001, 0002.
--
-- Permisos:
--   - gustos y perfiles: cada usuario lee y escribe SOLO lo suyo.
--   - descubrimientos (la Discoteca): el usuario solo los lee; los escribe el
--     backend con la clave secreta (service_role) después de generarlos, así
--     nadie puede inventarse un disco o sus Liner notes desde el navegador.
--   - anon (sin sesión) no ve nada.
-- Al borrar la cuenta (auth.users) se borra todo lo del usuario.
--
-- Este timestamp va a mano después de 20261216090100: el CLI genera nombres
-- en UTC y quedaría antes de la última migración aplicada.


-- ---------------------------------------------------------------------------
-- Gustos: los artistas y álbumes que eligió el usuario (entre 3 y 10).
-- El mínimo lo pide el backend antes de generar; el máximo lo cuida la base.
-- ---------------------------------------------------------------------------
create table public.gustos (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('artista', 'album')),
  spotify_id text not null,
  nombre text not null,
  -- Solo para álbumes: de quién es.
  artista text,
  imagen_url text,
  creado_en timestamptz not null default now(),
  unique (usuario, tipo, spotify_id),
  check ((tipo = 'album') = (artista is not null))
);

-- unique (usuario, …) ya indexa usuario: sirve para las políticas y el cascade.

alter table public.gustos enable row level security;

create policy "gustos: el usuario ve los suyos"
  on public.gustos for select
  to authenticated
  using ((select auth.uid()) = usuario);

create policy "gustos: el usuario agrega los suyos"
  on public.gustos for insert
  to authenticated
  with check ((select auth.uid()) = usuario);

create policy "gustos: el usuario borra los suyos"
  on public.gustos for delete
  to authenticated
  using ((select auth.uid()) = usuario);

-- Máximo 10 Gustos por usuario. El candado por usuario evita que dos
-- inserts simultáneos pasen los dos con 9 ya guardados.
create function public.gustos_maximo_diez()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('liner.gustos:' || new.usuario::text));
  if (select count(*) from public.gustos where usuario = new.usuario) >= 10 then
    raise exception 'Máximo 10 Gustos por usuario'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.gustos_maximo_diez() from public, anon, authenticated;

create trigger gustos_maximo_diez
  before insert on public.gustos
  for each row execute function public.gustos_maximo_diez();

revoke all on table public.gustos from public, anon, authenticated;
grant select, insert, delete on table public.gustos to authenticated;
grant select, insert, update, delete on table public.gustos to service_role;


-- ---------------------------------------------------------------------------
-- Perfiles: una fila por usuario, con su Preferencia (opcional, lista cerrada).
-- ---------------------------------------------------------------------------
create table public.perfiles (
  usuario uuid primary key default auth.uid()
    references auth.users (id) on delete cascade,
  preferencia text
    check (preferencia in ('en_espanol', 'en_portugues', 'en_ingles')),
  actualizado_en timestamptz not null default now()
);

alter table public.perfiles enable row level security;

create policy "perfiles: el usuario ve el suyo"
  on public.perfiles for select
  to authenticated
  using ((select auth.uid()) = usuario);

create policy "perfiles: el usuario crea el suyo"
  on public.perfiles for insert
  to authenticated
  with check ((select auth.uid()) = usuario);

create policy "perfiles: el usuario cambia el suyo"
  on public.perfiles for update
  to authenticated
  using ((select auth.uid()) = usuario)
  with check ((select auth.uid()) = usuario);

revoke all on table public.perfiles from public, anon, authenticated;
grant select, insert, update on table public.perfiles to authenticated;
grant select, insert, update, delete on table public.perfiles to service_role;


-- ---------------------------------------------------------------------------
-- Descubrimientos: la Discoteca. Uno por usuario y por día (el día local del
-- usuario). Lo escribe solo el backend.
-- ---------------------------------------------------------------------------
create table public.descubrimientos (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users (id) on delete cascade,
  fecha date not null,
  album text not null,
  artista text not null,
  anio text not null,
  genero text not null,
  spotify_album_id text,
  cover_url text not null,
  spotify_url text not null,
  -- hook, artistStory, albumMoment, worldContext, whyYou, listenFor
  liner_notes jsonb not null check (jsonb_typeof(liner_notes) = 'object'),
  creado_en timestamptz not null default now(),
  unique (usuario, fecha)
);

-- unique (usuario, fecha) ya indexa usuario.

alter table public.descubrimientos enable row level security;

create policy "descubrimientos: el usuario ve los suyos"
  on public.descubrimientos for select
  to authenticated
  using ((select auth.uid()) = usuario);

revoke all on table public.descubrimientos from public, anon, authenticated;
grant select on table public.descubrimientos to authenticated;
grant select, insert, update, delete on table public.descubrimientos to service_role;

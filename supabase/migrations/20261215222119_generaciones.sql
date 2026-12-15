-- Generaciones: cada vez que Liner arma un Descubrimiento del día nuevo con
-- Claude, termine bien o mal (ver GLOSSARY.md). Sirven para los límites
-- diarios (por usuario y para todo Liner) y como registro de costos.
--
-- Solo las usa el backend con la clave secreta (rol service_role). El
-- navegador (anon / authenticated) no puede leer, escribir ni llamar nada.

create table public.generaciones (
  id bigint generated always as identity primary key,
  -- Hoy es el id de Spotify; con el login propio será el usuario de Liner.
  usuario text not null,
  creada_en timestamptz not null default now(),
  resultado text not null default 'en_curso'
    check (resultado in ('en_curso', 'ok', 'error'))
);

-- Las dos consultas que importan: cuántas hoy en total, y cuántas hoy de un usuario.
create index generaciones_creada_en_idx on public.generaciones (creada_en);
create index generaciones_usuario_creada_en_idx on public.generaciones (usuario, creada_en);

-- RLS activado y sin políticas: nadie entra salvo service_role (que lo saltea).
alter table public.generaciones enable row level security;

revoke all on table public.generaciones from public, anon, authenticated;
grant select, insert, update on table public.generaciones to service_role;

-- Intenta empezar una Generación. Cuenta las de hoy (día UTC) y, si hay lugar,
-- la anota en el mismo paso. Devuelve:
--   { "permitida": true,  "id": <id de la fila> }
--   { "permitida": false, "motivo": "usuario" | "global" }
create function public.empezar_generacion(
  p_usuario text,
  p_tope_usuario integer,
  p_tope_global integer
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  inicio_del_dia timestamptz :=
    date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  del_usuario integer;
  de_todos integer;
  nueva_id bigint;
begin
  -- Un candado por transacción para TODAS las Generaciones: sin él, dos
  -- pedidos simultáneos podrían contar "queda un lugar" y pasar los dos.
  -- Con el volumen de Liner, serializar esto no cuesta nada.
  perform pg_advisory_xact_lock(hashtext('liner.generaciones'));

  select count(*) into de_todos
  from public.generaciones
  where creada_en >= inicio_del_dia;

  if de_todos >= p_tope_global then
    return jsonb_build_object('permitida', false, 'motivo', 'global');
  end if;

  select count(*) into del_usuario
  from public.generaciones
  where usuario = p_usuario and creada_en >= inicio_del_dia;

  if del_usuario >= p_tope_usuario then
    return jsonb_build_object('permitida', false, 'motivo', 'usuario');
  end if;

  insert into public.generaciones (usuario)
  values (p_usuario)
  returning id into nueva_id;

  return jsonb_build_object('permitida', true, 'id', nueva_id);
end;
$$;

-- Postgres deja ejecutar cualquier función nueva a PUBLIC: se lo sacamos, si
-- no cualquiera podría llamarla por la API REST con la clave pública.
revoke execute on function public.empezar_generacion(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.empezar_generacion(text, integer, integer)
  to service_role;

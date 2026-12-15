-- Tabla de prueba para confirmar que la app se conecta a Supabase.
-- Se borra (o se deja) cuando termina la prueba.
create table public.todos (
  id bigint generated always as identity primary key,
  title text not null
);

alter table public.todos enable row level security;

-- Cualquiera (con o sin sesión) puede leer. Nadie puede escribir desde la app.
create policy "todos se pueden leer"
  on public.todos for select
  to anon, authenticated
  using (true);

insert into public.todos (title) values ('Liner se conectó a Supabase');

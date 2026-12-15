-- En este proyecto las tablas nuevas de public no le dan permisos a nadie por
-- defecto: además de la política de RLS hace falta el GRANT explícito.
grant select on public.todos to anon, authenticated;

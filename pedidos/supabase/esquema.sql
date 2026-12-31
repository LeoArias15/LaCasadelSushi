-- Pedidos de cocina, La Casa del Sushi
-- Supabase > SQL Editor > pegar todo > Run. Se puede correr mas de una vez.
-- Usa tablas nuevas con prefijo cocina_, no toca las de la app anterior.

create table if not exists public.cocina_equipo (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.cocina_pedidos (
  id text primary key,
  nombre text not null check (char_length(nombre) between 1 and 80),
  dia date not null,
  hora text not null default '',
  tipo text not null default 'r' check (tipo in ('r','d')),
  dir text not null default '',
  tel text not null default '',
  envio numeric(10,2) not null default 0 check (envio >= 0),
  nota text not null default '',
  pago text not null default '' check (pago in ('','efectivo','transferencia')),
  items jsonb not null default '[]'::jsonb,
  st text not null default 'p' check (st in ('p','e','c')),
  total numeric(10,2),
  creado bigint not null
);
create index if not exists cocina_pedidos_dia on public.cocina_pedidos (dia desc);
create table if not exists public.cocina_hechos (
  pedido_id text not null references public.cocina_pedidos(id) on delete cascade,
  clave text not null,
  primary key (pedido_id, clave)
);
create table if not exists public.cocina_existencias (
  dia date not null,
  que text not null check (que in ('placas','salsa')),
  v numeric not null check (v >= 0),
  u numeric not null,
  primary key (dia, que)
);
create table if not exists public.cocina_ajustes (
  id int primary key default 1 check (id = 1),
  precios jsonb not null default '{}'::jsonb,
  ocultos jsonb not null default '[]'::jsonb,
  receta jsonb not null default '{}'::jsonb
);

-- Solo el equipo ve y cambia pedidos. Los clientes registrados en la app anterior NO tienen acceso.
create or replace function public.es_cocina() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.cocina_equipo where user_id = (select auth.uid())) $$;
revoke all on function public.es_cocina() from public, anon;
grant execute on function public.es_cocina() to authenticated;

alter table public.cocina_equipo enable row level security; -- sin politicas: solo se edita desde aqui
revoke all on public.cocina_equipo from anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['cocina_pedidos','cocina_hechos','cocina_existencias','cocina_ajustes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists equipo on public.%I', t);
    execute format('create policy equipo on public.%I for all to authenticated using ((select public.es_cocina())) with check ((select public.es_cocina()))', t);
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- DESPUES de crear el usuario en Authentication > Users, cambia el correo, quita los guiones y corre:
-- insert into public.cocina_equipo (user_id)
--   select id from auth.users where email = 'correo@ejemplo.com' on conflict do nothing;
